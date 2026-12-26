<?php
// 環境部監測網每小時發布一次全台測站資料。
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function stations(string $item, string $hour): array
{
    $url = "https://airtw.moenv.gov.tw/json/$item/Taiwan_$hour.json";
    $context = stream_context_create(['http' => ['timeout' => 4]]);
    $body = @file_get_contents($url, false, $context);
    if ($body === false) return [];

    // 尚未發布的時段可能回傳 HTML 錯誤頁。
    $rows = json_decode($body, true);
    if (!is_array($rows)) return [];
    return array_values(array_filter($rows, function ($row) use ($item) {
        return isset($row['id'], $row['txt']) && is_string($row['txt'])
            && ($item !== 'AQI' || (isset($row['county']) && preg_match('/\s+\d+/', $row['txt'])));
    }));
}

function latestReadings(): ?array
{
    $now = new DateTimeImmutable('now', new DateTimeZone('Asia/Taipei'));
    // 整點後可能尚未發布，依序往前找最近的可用時段。
    for ($i = 0; $i <= 3; $i++) {
        $hour = $now->modify("-$i hours")->format('YmdH');
        $aqi = stations('AQI', $hour);
        if ($aqi) {
            return ['hour' => $hour, 'aqi' => $aqi, 'pm25' => stations('PM25', $hour)];
        }
    }
    return null;
}

// 同時開啟頁面時只讓一個請求更新，其他請求共用結果。
$cache = fopen(sys_get_temp_dir() . '/taiwan-city-air-' . md5(__DIR__) . '.json', 'c+');
if (!$cache || !flock($cache, LOCK_EX)) {
    http_response_code(503);
    exit;
}
$saved = json_decode(stream_get_contents($cache), true);
$data = $saved['data'] ?? null;
if (time() >= ($saved['next'] ?? 0)) {
    $latest = latestReadings();
    if ($latest) {
        $data = $latest;
    } elseif ($data) {
        $data['stale'] = true;
    }
    $delay = $latest && $latest['pm25'] ? 600 : 120;
    rewind($cache);
    ftruncate($cache, 0);
    fwrite($cache, json_encode(['next' => time() + $delay, 'data' => $data]));
}
fclose($cache);
if (!$data) {
    http_response_code(503);
    exit;
}
echo json_encode($data, JSON_UNESCAPED_UNICODE);
