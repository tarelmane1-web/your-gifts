const WHATSAPP_NUMBER = "22224052023";

const PRODUCTS = {
    "صندوق المولود": { price: 3500, originalPrice: 4500, discount: 20 },
    "صندوق الضيافة": { price: 3000, originalPrice: 3500, discount: 15 },
    "صندوق العناية": { price: 4000, originalPrice: 5000, discount: 25 }
};

const COUPONS = {
    "BABY20": { percent: 20, onlyBox: "صندوق المولود", label: "خصم 20% على صندوق المولود" },
    "WELCOME10": { percent: 10, onlyBox: null, label: "خصم ترحيبي 10% على أي طلب" },
    "VIP30": { percent: 30, onlyBox: null, label: "خصم VIP 30% (محدود)" }
};

const PACKAGING = {
    "classic": { name: "كلاسيكي", price: 0 },
    "premium": { name: "فاخر", price: 500 },
    "colored": { name: "ملوّن", price: 300 }
};

let appliedCoupon = null;

let timeLeft = 24 * 60 * 60;
function updateTimer() {
    const h = Math.floor(timeLeft / 3600);
    const m = Math.floor((timeLeft % 3600) / 60);
    const s = timeLeft % 60;
    const el = document.getElementById('promoTimer');
    if (el) el.textContent = `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
    if (timeLeft > 0) timeLeft--;
}
setInterval(updateTimer, 1000);
updateTimer();

// 🎀 حساب السعر الإجمالي (منتج + تغليف - كوبون)
function calculateTotal() {
    const boxType = document.getElementById('boxType').value;
    const p = PRODUCTS[boxType];
    if (!p) return 0;

    const packPrice = getSelectedPackPrice();
    const couponPercent = appliedCoupon ? appliedCoupon.percent : 0;

    const afterCoupon = Math.round(p.price * (1 - couponPercent / 100));
    const total = afterCoupon + packPrice;

    return {
        basePrice: p.price,
        packPrice: packPrice,
        packName: getSelectedPackName(),
        couponPercent: couponPercent,
        total: total
    };
}

function getSelectedPackPrice() {
    const sel = document.querySelector('input[name="packaging"]:checked');
    return sel ? parseInt(sel.dataset.price) : 0;
}

function getSelectedPackName() {
    const sel = document.querySelector('input[name="packaging"]:checked');
    return sel ? PACKAGING[sel.value].name : 'كلاسيكي';
}

// 🎀 تحديث عرض السعر عند تغيير التغليف أو الكوبون
function updatePrice() {
    const calc = calculateTotal();
    const summary = document.getElementById('priceSummary');
    if (!summary || !calc.total) return;

    let html = `📦 السعر: ${calc.basePrice} + 🎀 تغليف ${calc.packName}: ${calc.packPrice}`;
    if (calc.couponPercent > 0) {
        html += ` - 🎟️ خصم ${calc.couponPercent}%`;
    }
    html += `<span class="total">الإجمالي: ${calc.total} أوقية</span>`;
    summary.innerHTML = html;
}

function openOrder(boxType) {
    document.getElementById('orderModal').style.display = 'block';
    document.getElementById('boxType').value = boxType;
    appliedCoupon = null;
    document.getElementById('coupon').value = '';
    document.getElementById('couponMsg').textContent = '';
    document.querySelector('input[name="packaging"][value="classic"]').checked = true;

    const p = PRODUCTS[boxType];
    document.getElementById('selectedProduct').innerHTML = `
        ${boxType}<br>
        <small>السعر: ${p.price} أوقية (بدلاً من ${p.originalPrice})</small>
    `;
    updatePrice();
}

function closeOrder() {
    document.getElementById('orderModal').style.display = 'none';
}

function applyCoupon() {
    const code = document.getElementById('coupon').value.trim().toUpperCase();
    const boxType = document.getElementById('boxType').value;
    const msg = document.getElementById('couponMsg');
    const p = PRODUCTS[boxType];

    if (!code) { msg.textContent = "اكتب كود الخصم أولاً"; msg.className = 'coupon-msg error'; return; }

    const c = COUPONS[code];
    if (!c) { msg.textContent = "❌ كود غير صحيح"; msg.className = 'coupon-msg error'; appliedCoupon = null; updatePrice(); return; }
    if (c.onlyBox && c.onlyBox !== boxType) {
        msg.textContent = `⚠️ هذا الكوبون لـ ${c.onlyBox} فقط`; msg.className = 'coupon-msg error'; appliedCoupon = null; updatePrice(); return;
    }

    appliedCoupon = { code, percent: c.percent };
    msg.innerHTML = `✅ ${c.label}`;
    msg.className = 'coupon-msg success';
    updatePrice();
}

function saveOrder(order) {
    const orders = JSON.parse(localStorage.getItem('gifts_orders') || '[]');
    orders.unshift(order);
    localStorage.setItem('gifts_orders', JSON.stringify(orders));
}

function displayOrders() {
    const orders = JSON.parse(localStorage.getItem('gifts_orders') || '[]');
    const container = document.getElementById('ordersList');
    if (!container) return;
    if (orders.length === 0) { container.innerHTML = '<p class="no-orders">لا توجد طلبات بعد 🎁</p>'; return; }
    container.innerHTML = orders.map(o => `
        <div class="order-item">
            <div class="order-info">
                <strong>${o.box_type}</strong>
                <span>${o.name} • ${o.phone}</span>
                <small>🎀 ${o.packName} ${o.date}${o.coupon ? ' 🎟️ ' + o.coupon : ''}</small>
            </div>
            <div class="order-price">${o.finalPrice} أوقية</div>
        </div>
    `).join('');
}

document.getElementById('orderForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const boxType = document.getElementById('boxType').value;
    const p = PRODUCTS[boxType];
    const calc = calculateTotal();

    const order = {
        name: document.getElementById('name').value,
        phone: document.getElementById('phone').value,
        location: document.getElementById('location').value,
        box_type: boxType,
        packName: calc.packName,
        packPrice: calc.packPrice,
        giftNote: document.getElementById('giftNote').value,
        price: p.price,
        finalPrice: calc.total,
        coupon: appliedCoupon ? appliedCoupon.code : '',
        message: document.getElementById('message').value,
        date: new Date().toLocaleString('ar-MR')
    };

    saveOrder(order);
    displayOrders();

    const msg = `🎁 طلب جديد من Your Gifts!

📦 المنتج: ${order.box_type}
🎀 التغليف: ${order.packName} (${order.packPrice} أوقية)
💌 رسالة البطاقة: ${order.giftNote || 'لا يوجد'}
💰 السعر الإجمالي: ${calc.total} أوقية
🎟️ الكوبون: ${order.coupon || 'لا يوجد'}
👤 الاسم: ${order.name}
📱 الهاتف: ${order.phone}
📍 الموقع: ${order.location}
📝 ملاحظات: ${order.message || 'لا يوجد'}

⏰ وقت الطلب: ${order.date}`;

    window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`, '_blank');
    closeOrder();
    e.target.reset();
    alert('✅ تم تسجيل طلبك!');
});

function shareProduct(boxType) {
    const p = PRODUCTS[boxType];
    const text = `🎁 ${boxType} من Your Gifts بـ ${p.price} أوقية فقط (خصم ${p.discount}%)! اطلب الآن 🇲🇷`;
    if (navigator.share) {
        navigator.share({ title: 'Your Gifts', text: text, url: location.href });
    } else {
        window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
    }
}

if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').then(() => console.log('✅ SW يعمل'));
}
window.addEventListener('load', displayOrders);
window.onclick = (e) => { if (e.target == document.getElementById('orderModal')) closeOrder(); };
