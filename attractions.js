const params = new URLSearchParams(location.search);
const view = params.get("view");
const favoritesOnly = view === "favorites";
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

const heading = favoritesOnly ? "我的珍藏" : allCities ? "全台景點" : city + "景點介紹";
$("#city-title").text(heading);
document.title = heading + "｜台灣城市探索";
$("#category").append(new Option("全部類別", ""));
const categories = new Set(places.map(place => place.category));
categories.forEach(category => $("#category").append(new Option(category, category)));
$("#category").on("change", renderPlaces);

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
            button.attr("aria-pressed", !saved).text(saved ? "♡ 珍藏" : "♥ 已珍藏");
            $("#favorite-link").text("我的珍藏（" + favorites.length + "）");
        }
    } catch {
        $("#feedback").text("無法儲存珍藏，請確認瀏覽器的網站儲存設定。");
    }
}

function renderPlaces() {
    const category = $("#category").val();
    const visible = places.filter(place =>
        (!favoritesOnly || favorites.includes(place.name)) && (!category || place.category === category)
    );
    $("#count").text(visible.length + " 個景點");
    $("#favorite-link").text("我的珍藏（" + favorites.length + "）");
    $("#trip-controls").toggleClass("d-none", !visible.length);
    const list = $("#attraction-list").empty();
    if (!visible.length) {
        const message = favoritesOnly && !favorites.length
            ? "還沒有珍藏的景點。到全台景點按「♡ 珍藏」即可加入。"
            : "這個類別目前沒有景點，請選擇其他類別。";
        $("<p>").addClass("w-100").text(message).appendTo(list);
        return;
    }

    visible.forEach(function (place) {
        const saved = favorites.includes(place.name);
        const query = encodeURIComponent(place.city + " " + place.name);
        const image = place.image ? `<img class="card-img-top" loading="lazy" src="${place.image}" alt="${place.name}">` : "";
        const credit = `<a class="small text-secondary px-3 pt-2" href="${place.photoSource}"
                            target="_blank" rel="noopener noreferrer">圖片來源 · ${place.photoCredit}</a>`;
        const card = $(`
            <section class="col">
                <article class="card attraction-card h-100">
                    ${image}
                    ${credit}
                    <div class="card-body card-content d-flex flex-column">
                        <div class="small text-secondary mb-2">${place.city} · ${place.category}</div>
                        <h3>${place.name}</h3>
                        <p>${place.description}</p>
                        <div class="d-flex gap-2 mt-auto">
                            <button type="button" class="btn btn-outline-danger favorite"
                                    aria-pressed="${saved}">${saved ? "♥ 已珍藏" : "♡ 珍藏"}</button>
                            <button type="button" class="btn btn-primary flex-grow-1 add-stop"
                                    data-city="${place.city}" data-name="${place.name}">加入行程</button>
                        </div>
                        <div>
                            <a class="google-link" href="https://www.google.com/search?q=${query}"
                               target="_blank" rel="noopener noreferrer">Google 搜尋景點</a>
                            <a class="map-link" href="https://www.google.com/maps/search/?api=1&query=${query}"
                               target="_blank" rel="noopener noreferrer">查看 Google Maps 地點</a>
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
