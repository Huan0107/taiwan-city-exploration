// 分享網址只包含目前行程的景點代碼與時間，不讀取其他行程或珍藏。
const sharedPlaces = new Map();
Object.entries(cityAttractions).forEach(([city, places]) => {
    places.forEach(place => sharedPlaces.set(place.id, { city, name: place.name }));
});

function shareLink() {
    const entries = [...sharedPlaces];
    const data = days.map(day => day.map(stop => {
        const match = entries.find(([, place]) => place.name === stop.name && place.city === stop.city);
        if (!match) throw new Error("找不到景點資料");
        return [match[0], stop.time || ""];
    }));
    const url = new URL("itinerary.html", location.href);
    url.hash = "trip=" + btoa(JSON.stringify(data)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    return url.href;
}

function readSharedTrip(token) {
    if (!/^[A-Za-z0-9_-]+$/.test(token) || token.length > 24000) throw new Error();
    const data = JSON.parse(atob(token.replace(/-/g, "+").replace(/_/g, "/")));
    if (!Array.isArray(data) || !data.length) throw new Error();
    const result = data.map(day => {
        if (!Array.isArray(day) || day.length > sharedPlaces.size) throw new Error();
        const seen = new Set();
        return day.map(item => {
            if (!Array.isArray(item) || item.length !== 2) throw new Error();
            const [id, time] = item;
            if (!sharedPlaces.has(id) || seen.has(id) || typeof time !== "string" ||
                (time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time))) throw new Error();
            seen.add(id);
            return { ...sharedPlaces.get(id), time };
        });
    });
    if (!result.some(day => day.length)) throw new Error();
    return result;
}

function openPreview() {
    previewMode = true;
    $("#trip-toolbar, #share-panel, #add-place, #add-day").addClass("d-none");
    $("#preview").removeClass("d-none");
    $("#trip-title").text("朋友分享的行程");
    $("#trip-description").text("查看各天的景點、抵達時間和路線");
    try {
        days = readSharedTrip(location.hash.slice(6));
        activeDay = 0;
        renderTrip();
        $("#empty").text("這天尚未安排景點。");
    } catch {
        $("#trip-content, #save-copy").addClass("d-none");
        $("#preview-message").text("這個行程連結無效或不完整，請好友重新分享。");
    }
}

$(function () {
    if (location.hash.startsWith("#trip=")) openPreview();
    $(window).on("hashchange", () => location.reload());

    $("#share-trip").on("click", function () {
        $("#share-panel").removeClass("d-none");
        $("#share-url").val("");
        $("#copy-url").prop("disabled", true);
        if (location.protocol === "file:" || ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname)) {
            $("#share-status").text("目前是本機預覽。請從公開網站開啟行程，才能產生朋友可用的連結。");
            return;
        }
        try {
            const url = shareLink();
            if (url.length > 24000) throw new Error();
            $("#share-url").val(url).trigger("select");
            $("#copy-url").prop("disabled", false);
            $("#share-status").text("朋友會看到分享當下的內容。修改後請重新產生連結。");
        } catch {
            $("#share-status").text("無法產生連結，請檢查行程長度及景點資料。");
        }
    });

    $("#copy-url").on("click", async function () {
        const field = $("#share-url")[0];
        try {
            await navigator.clipboard.writeText(field.value);
            $("#share-status").text("已複製連結，可以貼給朋友了。");
        } catch {
            field.focus();
            field.select();
            $("#share-status").text("請手動複製已選取的連結。");
        }
    });

    $("#save-copy").on("click", function () {
        try {
            let number = 1;
            while (localStorage.getItem(copyPrefix + number) !== null) number++;
            const key = copyPrefix + number;
            localStorage.setItem(key, JSON.stringify(days));
            localStorage.setItem(activeKey, key);
            location.replace("itinerary.html");
        } catch {
            $("#preview-message").text("無法另存，請確認瀏覽器允許儲存網站資料。");
        }
    });
});
