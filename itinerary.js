// 每一天依照造訪順序儲存縣市與景點名稱。
const originalKey = "taiwan-city-itinerary";
const copyPrefix = originalKey + "-copy-";
const activeKey = originalKey + "-active";
let tripKey = originalKey;
let previewMode = false;
let days = [[]];
let activeDay = 0;

function loadTrip() {
    try {
        const picker = $("#trip-picker").empty();
        picker.append(new Option("我的行程", originalKey));
        const copies = Object.keys(localStorage).filter(key => key.startsWith(copyPrefix))
            .sort((a, b) => Number(a.slice(copyPrefix.length)) - Number(b.slice(copyPrefix.length)));
        copies.forEach(key => picker.append(new Option("行程副本 " + key.slice(copyPrefix.length), key)));
        const active = localStorage.getItem(activeKey);
        tripKey = copies.includes(active) ? active : originalKey;
        picker.val(tripKey);
        const saved = JSON.parse(localStorage.getItem(tripKey));
        days = [[]];
        if (Array.isArray(saved) && saved.length && saved.every(Array.isArray)) {
            days = saved;
        }
    } catch {
        $("#feedback").text("瀏覽器無法讀取行程，請確認網站儲存設定。");
    }
}

function saveTrip(message) {
    try {
        localStorage.setItem(tripKey, JSON.stringify(days));
        $("#share-panel").addClass("d-none");
        $("#feedback").text(message);
    } catch {
        $("#feedback").text("儲存失敗，請允許瀏覽器儲存網站資料。");
    }
}

// 舊行程和未填時間的景點排在已排定的景點之後。
function sortStops(stops) {
    stops.sort((a, b) => (a.time || "24:00").localeCompare(b.time || "24:00"));
}

function addStop(city, name) {
    const stops = days[activeDay];
    if (stops.some(stop => stop.city === city && stop.name === name)) {
        $("#feedback").text("第 " + (activeDay + 1) + " 天已有「" + name + "」。");
        return;
    }
    stops.push({ city, name, time: $("#visit-time").val() });
    sortStops(stops);
    $("#visit-time").val("");
    saveTrip("已將「" + name + "」加入第 " + (activeDay + 1) + " 天。");
}

function dayOptions(select) {
    select.empty();
    days.forEach(function (_, index) {
        select.append(new Option("第 " + (index + 1) + " 天", index));
    });
    select.val(activeDay);
}

// 手機瀏覽器最多支援三個中途站，分段時沿用上一段的終點。
function renderRoutes(stops) {
    const routes = $("#routes").empty();
    const places = stops.map(stop => stop.city + " " + stop.name);
    $("#route-note").text(places.length > 5 ? "每段最多 5 站，下一段從上一段的終點出發。" :
        places.length === 1 ? "加入第二個景點後即可查看路線。" : "");
    for (let start = 0; start < places.length - 1; start += 4) {
        const end = Math.min(start + 4, places.length - 1);
        const params = new URLSearchParams({
            api: "1", origin: places[start], destination: places[end]
        });
        if (end > start + 1) params.set("waypoints", places.slice(start + 1, end).join("|"));
        const label = places.length > 5 ? "第 " + (start + 1) + "～" + (end + 1) + " 站" : "今日路線";
        $("<a>").addClass("btn btn-success").attr({
            href: "https://www.google.com/maps/dir/?" + params,
            target: "_blank", rel: "noopener noreferrer"
        }).text("Google Maps · " + label).appendTo(routes);
    }
}

function renderTrip() {
    const stops = days[activeDay];
    $("#days").empty();
    days.forEach(function (day, index) {
        const selected = index === activeDay;
        $("<button>").addClass(selected ? "btn btn-primary" : "btn btn-outline-primary")
            .attr("aria-pressed", selected)
            .text("第 " + (index + 1) + " 天（" + day.length + "）")
            .on("click", function () {
                activeDay = index;
                $("#feedback").empty();
                renderTrip();
            }).appendTo("#days");
    });
    $("#day-title").text("第 " + (activeDay + 1) + " 天 · " + stops.length + " 個景點");
    $("#delete-day").toggle(!previewMode && days.length > 1);
    $("#share-trip").prop("disabled", !days.some(day => day.length));
    $("#empty").toggle(stops.length === 0);
    $("#stops").empty();
    renderRoutes(stops);

    stops.forEach(function (stop, index) {
        const row = $("<li>").addClass("card p-3 mb-2 border-0 shadow-sm").appendTo("#stops");
        const title = $("<div>").addClass("d-flex flex-wrap align-items-center gap-2").appendTo(row);
        if (previewMode) {
            $("<span>").addClass("text-primary").text(stop.time || "時間未定").appendTo(title);
        } else {
            const timeLabel = $("<label>").addClass("d-flex align-items-center gap-2").text("抵達").appendTo(title);
            $("<input>").attr({ type: "time", "aria-label": stop.name + "抵達時間" })
                .addClass("form-control w-auto").val(stop.time || "").on("change", function () {
                    stop.time = this.value;
                    sortStops(stops);
                    saveTrip("已更新「" + stop.name + "」的抵達時間。");
                    renderTrip();
                }).appendTo(timeLabel);
        }
        $("<strong>").text((index + 1) + ". " + stop.name).appendTo(title);
        $("<span>").addClass("text-secondary").text(stop.city).appendTo(title);
        $("<a>").attr({
            href: "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(stop.city + " " + stop.name),
            target: "_blank", rel: "noopener noreferrer"
        }).text("Google Maps").appendTo(title);

        if (previewMode) return;
        const controls = $("<div>").addClass("d-flex flex-wrap gap-2 mt-3").appendTo(row);
        function moveTo(position) {
            // 調整順序時，兩個景點交換時段，維持當天的時間順序。
            const other = stops[position];
            [stop.time, other.time] = [other.time, stop.time];
            stops.splice(index, 1);
            stops.splice(position, 0, stop);
            saveTrip("已更新景點順序。");
            renderTrip();
        }
        $("<button>").addClass("btn btn-outline-secondary").text("上移")
            .prop("disabled", index === 0).on("click", () => moveTo(index - 1)).appendTo(controls);
        $("<button>").addClass("btn btn-outline-secondary").text("下移")
            .prop("disabled", index === stops.length - 1).on("click", () => moveTo(index + 1)).appendTo(controls);
        if (days.length > 1) {
            const select = $("<select>").addClass("form-select w-auto")
                .attr("aria-label", "移動「" + stop.name + "」到其他天").appendTo(controls);
            dayOptions(select);
            select.on("change", function () {
                const target = Number(this.value);
                if (days[target].some(item => item.city === stop.city && item.name === stop.name)) {
                    $("#feedback").text("第 " + (target + 1) + " 天已有「" + stop.name + "」。");
                    select.val(activeDay);
                    return;
                }
                stops.splice(index, 1);
                days[target].push(stop);
                sortStops(days[target]);
                saveTrip("已將「" + stop.name + "」移到第 " + (target + 1) + " 天。");
                renderTrip();
            });
        }
        $("<button>").addClass("btn btn-outline-danger").text("移除").on("click", function () {
            stops.splice(index, 1);
            saveTrip("已移除「" + stop.name + "」。");
            renderTrip();
        }).appendTo(controls);
    });
}

$(function () {
    $("#county").on("change", function () {
        const select = $("#place").empty();
        cityAttractions[this.value].forEach(place => select.append(new Option(place.name, place.name)));
    });
    Object.keys(cityAttractions).forEach(city => $("#county").append(new Option(city, city)));
    $("#county").trigger("change");
    $("#add-place").on("submit", function (event) {
        event.preventDefault();
        addStop($("#county").val(), $("#place").val());
        renderTrip();
    });
    $("#add-day").on("click", function () {
        days.push([]);
        activeDay = days.length - 1;
        saveTrip("已新增第 " + (activeDay + 1) + " 天。");
        renderTrip();
    });
    $("#delete-day").on("click", function () {
        if (days[activeDay].length && !confirm("確定刪除這天和所有景點？")) return;
        days.splice(activeDay, 1);
        activeDay = Math.min(activeDay, days.length - 1);
        saveTrip("已刪除這天。");
        renderTrip();
    });
    function refreshTrip() {
        if (previewMode) return;
        loadTrip();
        activeDay = Math.min(activeDay, days.length - 1);
        if ($("#stops").length) {
            renderTrip();
        } else {
            dayOptions($(".trip-day"));
        }
    }
    $("#trip-picker").on("change", function () {
        try {
            localStorage.setItem(activeKey, this.value);
            activeDay = 0;
            $("#feedback").empty();
            $("#share-panel").addClass("d-none");
            refreshTrip();
        } catch {
            $(this).val(tripKey);
            $("#feedback").text("無法切換行程，請確認瀏覽器儲存設定。");
        }
    });
    if (!location.hash.startsWith("#trip=") || !$("#stops").length) refreshTrip();
    $(window).on("pageshow", function (event) {
        if (event.originalEvent.persisted) refreshTrip();
    });
    $(".trip-day").on("change", function () {
        activeDay = Number(this.value);
        $(".trip-day").val(activeDay);
    });
    $("#attraction-list").on("click", ".add-stop", function () {
        addStop(this.dataset.city, this.dataset.name);
    });
});
