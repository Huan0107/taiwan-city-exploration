
// 台灣縣市中文名稱
const cityNames = {
    "TW-NWT": "新北市",
    "TW-HUA": "花蓮縣",
    "TW-PEN": "澎湖縣",
    "TW-LIE": "連江縣",
    "TW-KIN": "金門縣",
    "TW-KEE": "基隆市",
    "TW-TPE": "台北市",
    "TW-TAO": "桃園市",
    "TW-HSZ": "新竹市",
    "TW-HSQ": "新竹縣",
    "TW-MIA": "苗栗縣",
    "TW-ILA": "宜蘭縣",
    "TW-TXG": "台中市",
    "TW-CHA": "彰化縣",
    "TW-YUN": "雲林縣",
    "TW-CYI": "嘉義市",
    "TW-CYQ": "嘉義縣",
    "TW-TNN": "台南市",
    "TW-PIF": "屏東縣",
    "TW-KHH": "高雄市",
    "TW-TTT": "台東縣",
    "TW-NAN": "南投縣"
};

// 在地圖載入後，為每個縣市加上標籤與選取事件。
$(function () {
    const svg = $("#taiwan-map-container svg")[0];
    const popup = new bootstrap.Modal($("#city-popup")[0]);
    let selectedArea;

    // 離島原本在視窗外，縮小後放在本島左側。
    svg.setAttribute("viewBox", "315 195 570 795");
    const islands = {
        "TW-LIE": { x: 390, y: 260, scale: 0.58 },
        "TW-KIN": { x: 390, y: 415, scale: 0.43 },
        "TW-PEN": { x: 390, y: 590, scale: 0.65 }
    };
    const highlight = document.createElementNS(svg.namespaceURI, "g");
    highlight.setAttribute("class", "city-highlight");

    // 嘉義市範圍小，移到嘉義縣上方才能點選。
    svg.appendChild($("#TW-CYI")[0]);

    const offsets = {
        "TW-TPE": { x: -12, y: -4 },
        "TW-KEE": { x: 27, y: -10 },
        "TW-HSZ": { x: -20, y: 0 },
        "TW-HSQ": { x: 0, y: 6 },
        "TW-CYI": { x: -12, y: -10 },
        "TW-CYQ": { x: 12, y: 12 },
        "TW-TTT": { x: -35, y: -10 },
        "TW-PIF": { x: -15, y: -12 }
    };

    $.each(cityNames, function (id, city) {
        const area = document.getElementById(id);
        const bounds = area.getBBox();
        const offset = offsets[id] || { x: 0, y: 0 };
        const centerX = bounds.x + bounds.width / 2;
        const centerY = bounds.y + bounds.height / 2;
        const island = islands[id];
        if (island) {
            area.setAttribute("transform", "translate(" + island.x + " " + island.y + ") scale(" +
                island.scale + ") translate(" + -centerX + " " + -centerY + ")");
        }
        const label = document.createElementNS(svg.namespaceURI, "text");
        $(label).attr({
            x: island ? island.x : centerX + offset.x,
            y: island ? island.y + bounds.height * island.scale / 2 + 18 : centerY + offset.y,
            class: "city-label"
        }).text(city).appendTo(svg);

        // 在上層繪製放大輪廓，原本的點選範圍維持固定。
        function enlarge() {
            const copy = area.cloneNode(false);
            copy.removeAttribute("id");
            copy.removeAttribute("tabindex");
            copy.removeAttribute("role");
            copy.setAttribute("aria-hidden", "true");
            const x = island ? island.x : centerX;
            const y = island ? island.y : centerY;
            highlight.setAttribute("transform", "translate(" + x + " " + y +
                ") scale(1.14) translate(" + -x + " " + -y + ")");
            highlight.replaceChildren(copy);
        }
        function reset() {
            highlight.replaceChildren();
        }

        $(label).on("mouseenter", enlarge).on("mouseleave", reset)
            .on("click", function () { $(area).trigger("click"); });
        $(area).attr({ tabindex: 0, role: "button", "aria-label": city, "aria-haspopup": "dialog" })
            .on("mouseenter", enlarge)
            .on("mouseleave", reset)
            .on("click", function () {
                reset();
                selectedArea = this;
                const query = "?city=" + encodeURIComponent(city);
                $("#popup-city-name").text(city);
                $("#city-attractions").attr("href", "attractions.html" + query);
                $("#city-issues").attr("href", "issues.html" + query);
                popup.show();
            })
            .on("keydown", function (event) {
                if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    $(this).trigger("click");
                }
            });
    });

    svg.insertBefore(highlight, svg.querySelector(".city-label"));
    $("#city-popup").on("hidden.bs.modal", function () {
        selectedArea.focus();
    });
});
