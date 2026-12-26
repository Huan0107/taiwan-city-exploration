const params = new URLSearchParams(location.search);
const view = params.get("view");
let favoritesOnly = view === "favorites";
const allCities = favoritesOnly || view === "all";
const city = params.get("city") || "台東縣";
const favoriteKey = "taiwan-city-favorites";
const places = [];
let favorites = [];

Object.entries(cityAttractions).forEach(function ([county, attractions]) {
    if (allCities || county === city) {
        attractions.forEach(place => places.push({ ...place, city: county }));
    }
});

const heading = allCities ? "台灣景點探索" : city + "景點介紹";
$("#city-title").text(heading);
document.title = heading + "｜台灣城市探索";
$("#all-places").toggle(!allCities);

// 將原有的細分類整理為探索頁的四個主題。
const topics = {
    "自然風景": "自然景觀",
    "海岸與離島": "自然景觀",
    "歷史與信仰": "歷史古蹟",
    "休閒與地標": "文化體驗",
    "博物館與藝術": "文化體驗",
    "老街與美食": "美食商圈"
};
let category = "";
["", ...new Set(Object.values(topics))].forEach(function (topic) {
    $("<button>").attr({type: "button", "aria-pressed": !topic})
        .text(topic || "全部景點").on("click", function () {
            category = topic;
            $("#categories button").attr("aria-pressed", false);
            $(this).attr("aria-pressed", true);
            renderPlaces();
        }).appendTo("#categories");
});
$("#search").on("input", renderPlaces);
$("#favorite-link").on("click", function () {
    favoritesOnly = !favoritesOnly;
    renderPlaces();
});

function updateFavoriteButton() {
    $("#favorite-link").attr("aria-pressed", favoritesOnly)
        .text((favoritesOnly ? "♥ 顯示全部" : "♡ 顯示珍藏") + "（" + favorites.length + "）");
}

function loadFavorites() {
    try {
        const saved = JSON.parse(localStorage.getItem(favoriteKey));
        favorites = Array.isArray(saved) ? saved : [];
    } catch {
        $("#feedback").text("請允許瀏覽器儲存網站資料，才能使用珍藏。");
    }
}

function toggleFavorite(name, button) {
    const saved = favorites.includes(name);
    const updated = saved ? favorites.filter(item => item !== name) : [...favorites, name];
    try {
        localStorage.setItem(favoriteKey, JSON.stringify(updated));
        favorites = updated;
        $("#feedback").text(saved ? "已從珍藏移除「" + name + "」。" : "已珍藏「" + name + "」。");
        if (favoritesOnly) {
            renderPlaces();
        } else {
            button.attr("aria-pressed", !saved).text(saved ? "♡ 加入珍藏" : "♥ 已珍藏");
            updateFavoriteButton();
        }
    } catch {
        $("#feedback").text("無法儲存珍藏，請確認瀏覽器的網站儲存設定。");
    }
}

function renderPlaces() {
    const keyword = $("#search").val().trim().replaceAll("臺", "台");
    const visible = places.filter(place =>
        (!favoritesOnly || favorites.includes(place.name)) && (!category || topics[place.category] === category) &&
        (place.city + place.name).includes(keyword)
    );
    $("#count").text(visible.length + " 個景點");
    updateFavoriteButton();
    $("#trip-controls").toggleClass("d-none", !visible.length);
    const list = $("#attraction-list").empty();
    if (!visible.length) {
        const message = favoritesOnly && !favorites.length
            ? "還沒有珍藏的景點。按「顯示全部」選擇想珍藏的景點。"
            : "找不到符合的景點，請換個關鍵字或分類。";
        $("<p>").addClass("w-100").text(message).appendTo(list);
        return;
    }

    visible.forEach(function (place) {
        const saved = favorites.includes(place.name);
        const query = encodeURIComponent(place.city + " " + place.name);
        const image = place.image ? `<img class="card-img-top" loading="lazy" src="${place.image}" alt="${place.name}">` : "";
        const credit = `<a class="photo-credit" href="${place.photoSource}"
                            target="_blank" rel="noopener noreferrer">圖片來源 · ${place.photoCredit}</a>`;
        const card = $(`
            <section class="col">
                <article class="card attraction-card h-100">
                    ${image}
                    <div class="card-body card-content d-flex flex-column">
                        <div class="place-tag">${place.city} · ${topics[place.category]}</div>
                        <h3>${place.name}</h3>
                        <p>${place.description}</p>
                        <div class="place-actions">
                            <a class="map-link" href="https://www.google.com/maps/search/?api=1&query=${query}"
                               target="_blank" rel="noopener noreferrer">查看 Google Maps</a>
                            <button type="button" class="add-stop" data-city="${place.city}"
                                    data-name="${place.name}">加入行程</button>
                            <button type="button" class="favorite"
                                    aria-pressed="${saved}">${saved ? "♥ 已珍藏" : "♡ 加入珍藏"}</button>
                        </div>
                        <div class="references">
                            ${credit}
                            <a href="https://www.google.com/search?q=${query}"
                               target="_blank" rel="noopener noreferrer">搜尋景點</a>
                        </div>
                    </div>
                </article>
            </section>`);
        card.find(".favorite").on("click", () => toggleFavorite(place.name, card.find(".favorite")));
        list.append(card);
    });
}

loadFavorites();
renderPlaces();
$(window).on("pageshow", function (event) {
    if (event.originalEvent.persisted) {
        loadFavorites();
        renderPlaces();
    }
});
