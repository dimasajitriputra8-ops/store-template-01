
/* ========================================
   DERBAYMIX - JAVASCRIPT
   AUDIO PLAYER + SHOPPING CART
   ======================================== */

"use strict";

document.addEventListener("DOMContentLoaded", function () {

    /* ========================================
       1. PENGATURAN DASAR
       ======================================== */

    const products = Array.from(document.querySelectorAll(".product"));

    const topBar = document.querySelector(".top-bar");
    const menuButton = document.querySelector(".menu-button");
    const searchButton = document.querySelector(".search-button");
    const searchInput = document.querySelector(".search-input");
    const backToTop = document.querySelector(".back-to-top");

    const shapes = document.querySelectorAll(".music-shape");
    const headphone = document.querySelector(".music-headphone");

    const whatsappNumber = "6281378484995";

    /* ========================================
       2. FUNGSI FORMAT HARGA DAN WAKTU
       ======================================== */

    function formatPrice(price) {
        return new Intl.NumberFormat("id-ID", {
            style: "currency",
            currency: "IDR",
            maximumFractionDigits: 0
        }).format(price);
    }

    function formatTime(seconds) {
        if (!Number.isFinite(seconds) || seconds < 0) {
            return "0:00";
        }

        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = Math.floor(seconds % 60);

        return minutes + ":" +
            String(remainingSeconds).padStart(2, "0");
    }

    /* ========================================
       3. PEMUTAR MUSIK
       ======================================== */

    function setPlayButtonState(product, isPlaying) {
        const playIcon = product.querySelector(".play-icon");

        if (!playIcon) return;

        if (isPlaying) {
            playIcon.textContent = "";
            playIcon.classList.add("pause");
            product.classList.add("playing");
        } else {
            playIcon.textContent = "▶";
            playIcon.classList.remove("pause");
            product.classList.remove("playing");
        }
    }

    function renderProgress(product, percent) {
        const progress = product.querySelector(".progress");
        const progressKnob = product.querySelector(".progress-knob");

        if (!progress || !progressKnob) return;

        const safePercent = Math.max(0, Math.min(1, percent));
        const percentText = safePercent * 100 + "%";

        progress.style.width = percentText;
        progressKnob.style.left = percentText;
    }

    function stopOtherAudios(currentAudio) {
        products.forEach(function (otherProduct) {
            const otherAudio = otherProduct.querySelector("audio");

            if (!otherAudio || otherAudio === currentAudio) return;

            otherAudio.pause();
            otherAudio.currentTime = 0;

            setPlayButtonState(otherProduct, false);
            renderProgress(otherProduct, 0);

            const otherCurrentTime =
                otherProduct.querySelector(".current-time");

            if (otherCurrentTime) {
                otherCurrentTime.textContent = "0:00";
            }
        });
    }

    products.forEach(function (product) {

        const audio = product.querySelector("audio");
        const playButton = product.querySelector(".play-button");
        const progressBar = product.querySelector(".progress-bar");

        const currentTimeLabel =
            product.querySelector(".current-time");

        const totalTimeLabel =
            product.querySelector(".total-time");

        const spectrumBars =
            product.querySelectorAll(".mini-spectrum span");

        if (!audio || !playButton || !progressBar) return;

        let isDragging = false;

        let progressAnimationFrame = null;
        let spectrumAnimationFrame = null;

        let audioContext = null;
        let analyser = null;
        let frequencyData = null;

        let spectrumSourceReady = false;

        function prepareSpectrum() {

            if (
                spectrumSourceReady ||
                spectrumBars.length === 0
            ) {
                return;
            }

            const AudioContextClass =
                window.AudioContext ||
                window.webkitAudioContext;

            if (!AudioContextClass) return;

            try {

                audioContext = new AudioContextClass();

                analyser = audioContext.createAnalyser();
                analyser.fftSize = 256;

                const source =
                    audioContext.createMediaElementSource(audio);

                source.connect(analyser);
                analyser.connect(audioContext.destination);

                frequencyData =
                    new Uint8Array(analyser.frequencyBinCount);

                spectrumSourceReady = true;

            } catch (error) {

                audioContext = null;
                analyser = null;
                frequencyData = null;

                console.warn(
                    "Visualizer tidak tersedia:",
                    error
                );
            }
        }

        function animateSpectrum() {

            if (!analyser || !frequencyData || audio.paused) {
                return;
            }

            analyser.getByteFrequencyData(frequencyData);

            const bassValues = frequencyData.slice(0, 10);

            const averageBass =
                bassValues.reduce(function (sum, value) {
                    return sum + value;
                }, 0) / Math.max(bassValues.length, 1);

            spectrumBars.forEach(function (bar, index) {

                const frequency = frequencyData[index * 3] || 0;

                const bassBoost =
                    averageBass * (0.12 + index * 0.025);

                const height =
                    2 + frequency * 0.18 + bassBoost * 0.5;

                bar.style.height =
                    Math.min(height, 22) + "px";
            });

            spectrumAnimationFrame =
                requestAnimationFrame(animateSpectrum);
        }

        function updateProgressAnimation() {

            if (audio.paused) return;

            if (
                !isDragging &&
                Number.isFinite(audio.duration) &&
                audio.duration > 0
            ) {
                renderProgress(
                    product,
                    audio.currentTime / audio.duration
                );
            }

            if (currentTimeLabel) {
                currentTimeLabel.textContent =
                    formatTime(audio.currentTime);
            }

            progressAnimationFrame =
                requestAnimationFrame(updateProgressAnimation);
        }

        function seekFromPointer(event) {

            const rect = progressBar.getBoundingClientRect();

            if (
                rect.width <= 0 ||
                !Number.isFinite(audio.duration) ||
                audio.duration <= 0
            ) {
                return;
            }

            const percent =
                (event.clientX - rect.left) / rect.width;

            const safePercent =
                Math.max(0, Math.min(1, percent));

            audio.currentTime =
                safePercent * audio.duration;

            renderProgress(product, safePercent);

            if (currentTimeLabel) {
                currentTimeLabel.textContent =
                    formatTime(audio.currentTime);
            }
        }

        audio.addEventListener("loadedmetadata", function () {

            if (totalTimeLabel) {
                totalTimeLabel.textContent =
                    formatTime(audio.duration);
            }
        });

        audio.addEventListener("play", function () {

            setPlayButtonState(product, true);

            cancelAnimationFrame(progressAnimationFrame);

            updateProgressAnimation();

            if (analyser && !audio.paused) {

                cancelAnimationFrame(spectrumAnimationFrame);

                animateSpectrum();
            }
        });

        audio.addEventListener("pause", function () {

            cancelAnimationFrame(progressAnimationFrame);
            cancelAnimationFrame(spectrumAnimationFrame);

            setPlayButtonState(product, false);
        });

        audio.addEventListener("ended", function () {

            cancelAnimationFrame(progressAnimationFrame);
            cancelAnimationFrame(spectrumAnimationFrame);

            setPlayButtonState(product, false);

            renderProgress(product, 0);

            if (currentTimeLabel) {
                currentTimeLabel.textContent = "0:00";
            }

            spectrumBars.forEach(function (bar) {
                bar.style.height = "8px";
            });
        });

        audio.addEventListener("error", function () {

            console.error(
                "Audio gagal dimuat:",
                audio.currentSrc || "Sumber audio tidak ditemukan"
            );
        });

        playButton.addEventListener("click", async function () {

            if (audio.paused) {

                stopOtherAudios(audio);

                prepareSpectrum();

                if (
                    audioContext &&
                    audioContext.state === "suspended"
                ) {
                    try {
                        await audioContext.resume();
                    } catch (error) {
                        console.warn(
                            "AudioContext tidak dapat dijalankan:",
                            error
                        );
                    }
                }

                try {

                    await audio.play();

                } catch (error) {

                    setPlayButtonState(product, false);

                    console.error(
                        "Audio tidak dapat diputar:",
                        error
                    );
                }

            } else {

                audio.pause();
            }
        });

        progressBar.addEventListener("pointerdown", function (event) {

            if (
                !Number.isFinite(audio.duration) ||
                audio.duration <= 0
            ) {
                return;
            }

            isDragging = true;

            if (
                typeof progressBar.setPointerCapture === "function"
            ) {
                progressBar.setPointerCapture(event.pointerId);
            }

            seekFromPointer(event);
        });

        progressBar.addEventListener("pointermove", function (event) {

            if (!isDragging) return;

            event.preventDefault();

            seekFromPointer(event);
        });

        function stopDragging() {
            isDragging = false;
        }

        progressBar.addEventListener("pointerup", stopDragging);

        progressBar.addEventListener(
            "pointercancel",
            stopDragging
        );

        progressBar.addEventListener(
            "lostpointercapture",
            stopDragging
        );
    });


    /* ========================================
       4. FITUR PENCARIAN PRODUK
       ======================================== */

    if (topBar && searchButton && searchInput) {

        function filterProducts(searchTerm) {

            const normalizedTerm =
                searchTerm.trim().toLocaleLowerCase("id");

            products.forEach(function (product) {

                const productName =
                    product.textContent.toLocaleLowerCase("id");

                product.hidden =
                    normalizedTerm !== "" &&
                    !productName.includes(normalizedTerm);
            });
        }

        function closeSearch() {

            topBar.classList.remove("search-active");

            searchInput.value = "";

            filterProducts("");
        }

        searchButton.addEventListener("click", function () {

            const isSearchOpen =
                topBar.classList.contains("search-active");

            if (
                isSearchOpen &&
                searchInput.value.trim() === ""
            ) {
                closeSearch();
                return;
            }

            topBar.classList.add("search-active");

            searchInput.focus();
        });

        searchInput.addEventListener("input", function () {

            filterProducts(searchInput.value);
        });

        searchInput.addEventListener("keydown", function (event) {

            if (event.key === "Escape") {

                closeSearch();

                searchButton.focus();
            }
        });

        document.addEventListener("click", function (event) {

            if (
                topBar.classList.contains("search-active") &&
                !topBar.contains(event.target) &&
                searchInput.value.trim() === ""
            ) {
                closeSearch();
            }
        });
    }


    /* ========================================
       5. MENU NAVIGASI
       ======================================== */

    if (topBar && menuButton) {

        const menuPanel = document.createElement("div");

        menuPanel.className = "derbaymix-menu-panel";

        menuPanel.hidden = true;

        Object.assign(menuPanel.style, {
            position: "absolute",
            top: "52px",
            left: "0",
            zIndex: "20",
            minWidth: "150px",
            padding: "8px",
            background: "#1a1025",
            border: "1px solid rgba(155, 77, 255, 0.35)",
            borderRadius: "10px",
            boxShadow: "0 8px 24px rgba(0, 0, 0, 0.35)"
        });

        const menuItems = [
            {
                label: "Beranda",
                target: ".header"
            },
            {
                label: "Produk",
                target: ".product"
            }
        ];

        menuItems.forEach(function (item) {

            const link = document.createElement("a");

            link.href = item.target;

            link.textContent = item.label;

            Object.assign(link.style, {
                display: "block",
                padding: "10px 12px",
                color: "#fff",
                fontSize: "14px",
                textDecoration: "none",
                borderRadius: "6px"
            });

            link.addEventListener("mouseenter", function () {

                link.style.background =
                    "rgba(155, 77, 255, 0.2)";
            });

            link.addEventListener("mouseleave", function () {

                link.style.background = "transparent";
            });

            link.addEventListener("click", function (event) {

                event.preventDefault();

                const target =
                    document.querySelector(item.target);

                if (target) {

                    target.scrollIntoView({
                        behavior: "smooth",
                        block: "start"
                    });
                }

                menuPanel.hidden = true;

                menuButton.setAttribute(
                    "aria-expanded",
                    "false"
                );
            });

            menuPanel.appendChild(link);
        });

        topBar.style.position = "relative";

        topBar.appendChild(menuPanel);

        menuButton.setAttribute("aria-expanded", "false");

        menuButton.setAttribute(
            "aria-label",
            "Buka menu"
        );

        menuButton.addEventListener("click", function () {

            menuPanel.hidden = !menuPanel.hidden;

            menuButton.setAttribute(
                "aria-expanded",
                String(!menuPanel.hidden)
            );
        });

        document.addEventListener("click", function (event) {

            if (!topBar.contains(event.target)) {

                menuPanel.hidden = true;

                menuButton.setAttribute(
                    "aria-expanded",
                    "false"
                );
            }
        });
    }


    /* ========================================
       6. TOMBOL BELI LANGSUNG VIA WHATSAPP
       ======================================== */

    document.querySelectorAll(".buy-button").forEach(
        function (buyButton) {

            buyButton.addEventListener("click", function (event) {

                event.preventDefault();

                const product =
                    buyButton.closest(".product");

                const productTitle =
                    product ? product.querySelector("h3") : null;

                if (!productTitle) return;

                const productName =
                    productTitle.textContent.trim();

                const message =
                    "Bang, mau beli " + productName;

                const whatsappUrl =
                    "https://wa.me/" +
                    whatsappNumber +
                    "?text=" +
                    encodeURIComponent(message);

                window.open(
                    whatsappUrl,
                    "_blank",
                    "noopener,noreferrer"
                );
            });
        }
    );


    /* ========================================
       7. SISTEM KERANJANG
       ======================================== */

    const CART_STORAGE_KEY = "derbaymix_cart_v1";

    const cartOverlay =
        document.getElementById("cartOverlay");

    const cartPanel =
        document.getElementById("cartPanel");

    const cartClose =
        document.getElementById("cartClose");

    const cartItems =
        document.getElementById("cartItems");

    const cartTotal =
        document.getElementById("cartTotal");

    const cartCheckout =
        document.getElementById("cartCheckout");

    const floatingCheckout =
        document.getElementById("floatingCheckout");

    const floatingCartButton =
        document.getElementById("floatingCartButton");

    const floatingCheckoutButton =
        document.getElementById("floatingCheckoutButton");

    const cartCount =
        document.getElementById("cartCount");

    const floatingTotal =
        document.getElementById("floatingTotal");

    const cartToast =
        document.getElementById("cartToast");

    // Isi keranjang disimpan sebagai array.
    let cart = [];

    // ID produk yang tersedia di halaman.
    const productCatalog = new Map();

    products.forEach(function (product) {

        const id = product.dataset.productId;

        const price = Number(product.dataset.productPrice);

        const titleElement = product.querySelector("h3");

        if (
            !id ||
            !Number.isSafeInteger(price) ||
            price < 0 ||
            !titleElement
        ) {
            console.warn(
                "Data produk tidak lengkap:",
                product
            );

            return;
        }

        productCatalog.set(id, {
            id: id,
            name: titleElement.textContent.trim(),
            price: price
        });
    });


    /* ========================================
       8. MEMBACA KERANJANG DARI LOCAL STORAGE
       ======================================== */

    function loadCart() {

        try {

            const savedCart =
                localStorage.getItem(CART_STORAGE_KEY);

            if (!savedCart) return [];

            const parsedCart = JSON.parse(savedCart);

            if (!Array.isArray(parsedCart)) {
                return [];
            }

            const validCart = [];

            parsedCart.forEach(function (item) {

                if (
                    !item ||
                    typeof item.id !== "string" ||
                    !productCatalog.has(item.id)
                ) {
                    return;
                }

                // Ambil nama dan harga dari katalog halaman,
                // bukan dari data penyimpanan.
                const product =
                    productCatalog.get(item.id);

                if (
                    !validCart.some(function (existingItem) {
                        return existingItem.id === item.id;
                    })
                ) {
                    validCart.push({
                        id: product.id,
                        name: product.name,
                        price: product.price
                    });
                }
            });

            return validCart;

        } catch (error) {

            console.warn(
                "Keranjang gagal dibaca:",
                error
            );

            return [];
        }
    }


    /* ========================================
       9. MENYIMPAN KERANJANG
       ======================================== */

    function saveCart() {

        try {

            localStorage.setItem(
                CART_STORAGE_KEY,
                JSON.stringify(cart)
            );

        } catch (error) {

            console.error(
                "Keranjang gagal disimpan:",
                error
            );

            showToast(
                "Penyimpanan keranjang tidak tersedia di browser ini."
            );
        }
    }


    /* ========================================
       10. NOTIFIKASI
       ======================================== */

    let toastTimer = null;

    function showToast(message) {

        if (!cartToast) return;

        cartToast.textContent = message;

        cartToast.classList.add("show");

        clearTimeout(toastTimer);

        toastTimer = setTimeout(function () {

            cartToast.classList.remove("show");

        }, 2500);
    }


    /* ========================================
       11. MENGHITUNG TOTAL HARGA
       ======================================== */

    function calculateTotal() {

        return cart.reduce(function (total, item) {

            return total + item.price;

        }, 0);
    }


    /* ========================================
       12. MEMPERBARUI BADGE DAN TOTAL
       ======================================== */

    function updateCartSummary() {

        const total = calculateTotal();

        const totalItems = cart.length;

        if (cartCount) {
            cartCount.textContent = totalItems;
        }

        if (cartTotal) {
            cartTotal.textContent = formatPrice(total);
        }

        if (floatingTotal) {
            floatingTotal.textContent = formatPrice(total);
        }

        if (floatingCheckout) {

            floatingCheckout.hidden =
                totalItems === 0;
        }

        if (cartCheckout) {

            cartCheckout.disabled =
                totalItems === 0;
        }
    }


    /* ========================================
       13. MENAMPILKAN ISI KERANJANG
       ======================================== */

    function renderCart() {

        if (!cartItems) return;

        cartItems.replaceChildren();

        if (cart.length === 0) {

            const emptyMessage =
                document.createElement("p");

            emptyMessage.className = "cart-empty";

            emptyMessage.textContent =
                "Keranjang kamu masih kosong.";

            cartItems.appendChild(emptyMessage);

            updateCartSummary();

            return;
        }

        cart.forEach(function (item) {

            const itemElement =
                document.createElement("div");

            itemElement.className = "cart-item";

            const info =
                document.createElement("div");

            info.className = "cart-item-info";

            const name =
                document.createElement("div");

            name.className = "cart-item-name";

            name.textContent = item.name;

            const price =
                document.createElement("div");

            price.className = "cart-item-price";

            price.textContent =
                formatPrice(item.price);

            const removeButton =
                document.createElement("button");

            removeButton.type = "button";

            removeButton.className =
                "cart-remove-button";

            removeButton.textContent = "✕";

            removeButton.setAttribute(
                "aria-label",
                "Hapus " + item.name
            );

            removeButton.dataset.productId = item.id;

            info.appendChild(name);

            info.appendChild(price);

            itemElement.appendChild(info);

            itemElement.appendChild(removeButton);

            cartItems.appendChild(itemElement);
        });

        updateCartSummary();
    }


    /* ========================================
       14. MENAMBAHKAN PRODUK KE KERANJANG
       ======================================== */

    function addToCart(productId) {

        const selectedProduct =
            productCatalog.get(productId);

        if (!selectedProduct) {

            showToast("Produk tidak ditemukan.");

            return;
        }

        const alreadyExists =
            cart.some(function (item) {

                return item.id === productId;
            });

        // Produk yang sama tidak boleh masuk dua kali.
        if (alreadyExists) {

            showToast(
                selectedProduct.name +
                " sudah ada di keranjang."
            );

            return;
        }

        cart.push({
            id: selectedProduct.id,
            name: selectedProduct.name,
            price: selectedProduct.price
        });

        saveCart();

        renderCart();

        showToast(
            selectedProduct.name +
            " berhasil ditambahkan!"
        );
    }


    /* ========================================
       15. MENGHAPUS PRODUK DARI KERANJANG
       ======================================== */

    function removeFromCart(productId) {

        const removedItem =
            cart.find(function (item) {

                return item.id === productId;
            });

        if (!removedItem) return;

        cart = cart.filter(function (item) {

            return item.id !== productId;
        });

        saveCart();

        renderCart();

        showToast(
            removedItem.name +
            " dihapus dari keranjang."
        );
    }


    /* ========================================
       16. TOMBOL TAMBAH KE KERANJANG
       ======================================== */

    document.querySelectorAll(".add-cart-button").forEach(
        function (button) {

            button.addEventListener("click", function () {

                const product =
                    button.closest(".product");

                if (!product) return;

                const productId =
                    product.dataset.productId;

                addToCart(productId);

                button.classList.remove("added");

                void button.offsetWidth;

                button.classList.add("added");

                setTimeout(function () {

                    button.classList.remove("added");

                }, 400);
            });
        }
    );


    /* ========================================
       17. EVENT HAPUS PRODUK
       ======================================== */

    if (cartItems) {

        cartItems.addEventListener("click", function (event) {

            const removeButton =
                event.target.closest(".cart-remove-button");

            if (!removeButton) return;

            const productId =
                removeButton.dataset.productId;

            removeFromCart(productId);
        });
    }


    /* ========================================
       18. MEMBUKA PANEL KERANJANG
       ======================================== */

    function openCart() {

        if (!cartOverlay) return;

        cartOverlay.hidden = false;

        renderCart();

        requestAnimationFrame(function () {

            cartOverlay.classList.add("open");
        });

        document.body.style.overflow = "hidden";
    }


    /* ========================================
       19. MENUTUP PANEL KERANJANG
       ======================================== */

    function closeCart() {

        if (!cartOverlay) return;

        cartOverlay.classList.remove("open");

        document.body.style.overflow = "";

        setTimeout(function () {

            if (!cartOverlay.classList.contains("open")) {

                cartOverlay.hidden = true;
            }

        }, 300);
    }


    if (floatingCartButton) {

        floatingCartButton.addEventListener(
            "click",
            openCart
        );
    }

    if (cartClose) {

        cartClose.addEventListener(
            "click",
            closeCart
        );
    }

    if (cartOverlay) {

        cartOverlay.addEventListener("click", function (event) {

            if (event.target === cartOverlay) {

                closeCart();
            }
        });
    }

    document.addEventListener("keydown", function (event) {

        if (
            event.key === "Escape" &&
            cartOverlay &&
            !cartOverlay.hidden
        ) {
            closeCart();
        }
    });


    /* ========================================
       20. CHECKOUT WHATSAPP
       ======================================== */

    function checkoutWhatsApp() {

        if (cart.length === 0) {

            showToast("Keranjang masih kosong.");

            return;
        }

        const total = calculateTotal();

        let message =
            "Halo DERBAYMIX, saya ingin memesan:\n\n";

        cart.forEach(function (item, index) {

            message +=
                (index + 1) +
                ". " +
                item.name +
                " - " +
                formatPrice(item.price) +
                "\n";
        });

        message +=
            "\n------------------------\n";

        message +=
            "Total: " +
            formatPrice(total);

        message +=
            "\n\nMohon informasi pembayaran dan proses selanjutnya. Terima kasih.";

        const whatsappUrl =
            "https://wa.me/" +
            whatsappNumber +
            "?text=" +
            encodeURIComponent(message);

        window.open(
            whatsappUrl,
            "_blank",
            "noopener,noreferrer"
        );
    }


    if (cartCheckout) {

        cartCheckout.addEventListener(
            "click",
            checkoutWhatsApp
        );
    }

    if (floatingCheckoutButton) {

        floatingCheckoutButton.addEventListener(
            "click",
            checkoutWhatsApp
        );
    }


    /* ========================================
       21. MEMUAT KERANJANG SAAT HALAMAN DIBUKA
       ======================================== */

    cart = loadCart();

    renderCart();


    /* ========================================
       22. TOMBOL KEMBALI KE ATAS
       ======================================== */

    if (backToTop) {

        function updateBackToTopVisibility() {

            backToTop.style.display =
                window.scrollY > 400 ? "flex" : "none";
        }

        window.addEventListener(
            "scroll",
            updateBackToTopVisibility,
            { passive: true }
        );

        updateBackToTopVisibility();

        backToTop.addEventListener("click", function () {

            window.scrollTo({
                top: 0,
                behavior: "smooth"
            });
        });
    }


    /* ========================================
       23. ANIMASI ORNAMEN MUSIK
       ======================================== */

    shapes.forEach(function (shape) {

        shape.style.left =
            5 + Math.random() * 90 + "%";

        shape.style.top =
            5 + Math.random() * 90 + "%";

        shape.style.animationDuration =
            6 + Math.random() * 8 + "s";

        shape.style.fontSize =
            35 + Math.random() * 55 + "px";

        shape.style.opacity =
            (0.04 + Math.random() * 0.10).toFixed(2);

        shape.style.transform =
            "rotate(" +
            (Math.random() * 70 - 35) +
            "deg)";
    });

    if (headphone) {

        headphone.style.left =
            5 + Math.random() * 80 + "%";

        headphone.style.top =
            20 + Math.random() * 60 + "%";
    }

});

