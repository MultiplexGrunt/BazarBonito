/**
 * Renderizado nativo de tarjetas de resumen a HTML5 Canvas.
 * Evita clonar el DOM (como html2canvas) para generar imágenes PNG HD
 * en decenas de milisegundos, compatible con modo oscuro/claro y offline.
 */

function traceRoundedRect(ctx, x, y, w, h, r) {
    const radius = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(x, y, w, h, radius);
        return;
    }
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
}

function traceTopRoundedRect(ctx, x, y, w, h, r) {
    const radius = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.arcTo(x + w, y, x + w, y + radius, radius);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x, y + h);
    ctx.lineTo(x, y + radius);
    ctx.arcTo(x, y, x + radius, y, radius);
    ctx.closePath();
}

function truncateCanvasText(ctx, text, maxWidth) {
    if (!text || maxWidth <= 0) return '';
    if (ctx.measureText(text).width <= maxWidth) return text;
    const ellipsis = '…';
    let lo = 0;
    let hi = text.length;
    while (lo < hi) {
        const mid = (lo + hi + 1) >> 1;
        if (ctx.measureText(text.slice(0, mid) + ellipsis).width <= maxWidth) {
            lo = mid;
        } else {
            hi = mid - 1;
        }
    }
    return text.slice(0, lo) + ellipsis;
}

function ensureImageLoaded(imgEl) {
    if (!imgEl || !imgEl.getAttribute('src')) return Promise.resolve(null);
    if (imgEl.complete && imgEl.naturalWidth > 0) return Promise.resolve(imgEl);
    return new Promise((resolve) => {
        const tempImg = new Image();
        const src = imgEl.getAttribute('src');
        if (src && !src.startsWith('data:') && !src.startsWith('blob:')) {
            tempImg.crossOrigin = 'anonymous';
        }
        tempImg.onload = () => resolve(tempImg);
        tempImg.onerror = () => resolve(null);
        tempImg.src = src;
    });
}

function drawImageCover(ctx, img, x, y, w, h) {
    const iw = img.naturalWidth || img.width;
    const ih = img.naturalHeight || img.height;
    if (!iw || !ih) return;
    const imgRatio = iw / ih;
    const boxRatio = w / h;
    let sx = 0, sy = 0, sw = iw, sh = ih;
    if (imgRatio > boxRatio) {
        sw = ih * boxRatio;
        sx = (iw - sw) / 2;
    } else {
        sh = iw / boxRatio;
        sy = (ih - sh) / 2;
    }
    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

function drawReceiptHeaderIcon(ctx, x, y, size, color, isAvailableCard) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size / 24, size / 24);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (isAvailableCard) {
        // Icono package (Prendas Disponibles)
        ctx.beginPath();
        ctx.moveTo(16.5, 9.4);
        ctx.lineTo(7.5, 4.21);
        ctx.moveTo(21, 16);
        ctx.lineTo(21, 8);
        ctx.quadraticCurveTo(21, 6.7, 19.9, 6.1);
        ctx.lineTo(13, 2.2);
        ctx.quadraticCurveTo(12, 1.6, 11, 2.2);
        ctx.lineTo(4.1, 6.1);
        ctx.quadraticCurveTo(3, 6.7, 3, 8);
        ctx.lineTo(3, 16);
        ctx.quadraticCurveTo(3, 17.3, 4.1, 17.9);
        ctx.lineTo(11, 21.8);
        ctx.quadraticCurveTo(12, 22.4, 13, 21.8);
        ctx.lineTo(19.9, 17.9);
        ctx.quadraticCurveTo(21, 17.3, 21, 16);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(3.27, 6.96);
        ctx.lineTo(12, 12.01);
        ctx.lineTo(20.73, 6.96);
        ctx.moveTo(12, 22.08);
        ctx.lineTo(12, 12);
        ctx.stroke();
    } else {
        // Icono user-check (Compradora)
        ctx.beginPath();
        ctx.moveTo(16, 21);
        ctx.lineTo(16, 19);
        ctx.arc(12, 19, 4, 0, Math.PI, true);
        ctx.lineTo(2, 19);
        ctx.lineTo(2, 21);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(9, 7, 4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(16, 11);
        ctx.lineTo(18, 13);
        ctx.lineTo(22, 9);
        ctx.stroke();
    }
    ctx.restore();
}

function drawBagIcon(ctx, x, y, size, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size / 24, size / 24);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(6, 2);
    ctx.lineTo(3, 6);
    ctx.lineTo(3, 20);
    ctx.quadraticCurveTo(3, 22, 5, 22);
    ctx.lineTo(19, 22);
    ctx.quadraticCurveTo(21, 22, 21, 20);
    ctx.lineTo(21, 6);
    ctx.lineTo(18, 2);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(3, 6);
    ctx.lineTo(21, 6);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(12, 10, 4, 0, Math.PI, false);
    ctx.stroke();
    ctx.restore();
}

function drawNoImageIcon(ctx, cx, cy, size, color) {
    ctx.save();
    ctx.translate(cx - size / 2, cy - size / 2);
    ctx.scale(size / 24, size / 24);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    traceRoundedRect(ctx, 3, 3, 18, 18, 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(9, 9, 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(21, 15);
    ctx.lineTo(16, 10);
    ctx.lineTo(5, 21);
    ctx.stroke();
    ctx.restore();
}

export function canvasToPngBlob(canvas) {
    return new Promise((resolve, reject) => {
        canvas.toBlob((blob) => {
            if (blob) resolve(blob);
            else reject(new Error('No se pudo generar la imagen'));
        }, 'image/png');
    });
}

export async function renderReceiptToCanvas(cardElement) {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const palette = isDark ? {
        bgStart: '#14162e',
        bgEnd: '#0a0b18',
        glow: 'rgba(124, 58, 237, 0.14)',
        border: 'rgba(124, 58, 237, 0.22)',
        divider: 'rgba(255, 255, 255, 0.08)',
        icon: '#9f67ff',
        title: '#eef0ff',
        badgeBg: 'rgba(255, 255, 255, 0.06)',
        badgeBorder: 'rgba(255, 255, 255, 0.10)',
        badgeText: '#8b91b8',
        total: '#34d399',
        itemBg: 'rgba(255, 255, 255, 0.03)',
        itemBorder: 'rgba(255, 255, 255, 0.06)',
        imgBg: '#060710',
        prodName: '#eef0ff',
        prodPrice: '#c4b5fd',
        footerText: '#6b7299',
        footerBrand: '#8b91b8'
    } : {
        bgStart: '#fffcfd',
        bgEnd: '#ffeef2',
        glow: 'rgba(236, 72, 153, 0.08)',
        border: 'rgba(236, 72, 153, 0.20)',
        divider: 'rgba(236, 72, 153, 0.10)',
        icon: '#ec4899',
        title: '#ec4899',
        badgeBg: 'rgba(236, 72, 153, 0.06)',
        badgeBorder: 'rgba(236, 72, 153, 0.14)',
        badgeText: '#ec4899',
        total: '#34d399',
        itemBg: '#ffffff',
        itemBorder: 'rgba(236, 72, 153, 0.10)',
        imgBg: '#fff0f3',
        prodName: '#470a1e',
        prodPrice: '#ec4899',
        footerText: '#be185d',
        footerBrand: '#831843'
    };

    const isAvailableCard = cardElement.parentElement?.id === 'group-card-disponibles';
    const titleText = cardElement.querySelector('.group-user-name')?.textContent?.trim() || '';
    const badgeText = cardElement.querySelector('.group-qty-badge')?.textContent?.trim() || '';
    const totalText = cardElement.querySelector('.group-total-amount')?.textContent?.trim() || '';
    const footerSpans = cardElement.querySelectorAll('.summary-group-footer > span');
    const dateText = footerSpans[0]?.textContent?.trim() || '';
    const brandText = footerSpans[1]?.textContent?.trim() || 'Bonito Bazar';

    const itemNodes = Array.from(cardElement.querySelectorAll('.summary-product-item'));
    const itemsData = await Promise.all(itemNodes.map(async (node) => {
        const imgEl = node.querySelector('.summary-prod-img img');
        const img = imgEl ? await ensureImageLoaded(imgEl) : null;
        return {
            name: node.querySelector('.summary-prod-name')?.textContent?.trim() || '',
            price: node.querySelector('.summary-prod-price')?.textContent?.trim() || '',
            img
        };
    }));

    const rectWidth = Math.round(cardElement.getBoundingClientRect().width) || 640;
    const width = Math.max(320, Math.min(rectWidth, 1000));
    const padX = 20;
    const padY = 16;
    const innerW = width - padX * 2;
    const gridGap = 12;
    const sectionGap = 14;

    const minCol = width < 520 ? 130 : 160;
    const cols = Math.max(1, Math.floor((innerW + gridGap) / (minCol + gridGap)));
    const colW = (innerW - gridGap * (cols - 1)) / cols;
    const imgH = width < 520 ? 150 : 200;
    const infoH = 54;
    const itemH = imgH + infoH;
    const rows = Math.max(1, Math.ceil(itemsData.length / cols));
    const gridH = itemsData.length > 0 ? rows * itemH + (rows - 1) * gridGap : 0;

    const headerContentH = 44;
    const headerBottomPad = 10;
    const footerTopPad = 12;
    const footerH = 18;
    const totalHeight =
        padY +
        headerContentH +
        headerBottomPad +
        sectionGap +
        gridH +
        sectionGap +
        4 +
        footerTopPad +
        footerH +
        padY;

    const maxDimension = 2600;
    const maxArea = 3800000;
    let scale = 2;
    if (width * scale > maxDimension) scale = maxDimension / width;
    if (totalHeight * scale > maxDimension) scale = Math.min(scale, maxDimension / totalHeight);
    if (width * totalHeight * scale * scale > maxArea) {
        scale = Math.min(scale, Math.sqrt(maxArea / (width * totalHeight)));
    }
    scale = Math.max(1, scale);

    const canvas = document.createElement('canvas');
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(totalHeight * scale);
    // alpha: false evita cualquier canal transparente (evita que WhatsApp lo trate como sticker)
    const ctx = canvas.getContext('2d', { alpha: false });
    ctx.scale(scale, scale);

    // Fondo sólido opaco para las esquinas exteriores
    ctx.fillStyle = isDark ? '#0b0d1a' : '#fff0f3';
    ctx.fillRect(0, 0, width, totalHeight);

    const cardRadius = 22;

    // Fondo con degradado y borde redondeado
    traceRoundedRect(ctx, 0.5, 0.5, width - 1, totalHeight - 1, cardRadius);
    const bgGrad = ctx.createLinearGradient(0, 0, width, totalHeight);
    bgGrad.addColorStop(0, palette.bgStart);
    bgGrad.addColorStop(1, palette.bgEnd);
    ctx.fillStyle = bgGrad;
    ctx.fill();

    // Resplandor radial decorativo en esquina superior derecha
    ctx.save();
    ctx.clip();
    const glowGrad = ctx.createRadialGradient(width - 25, 25, 0, width - 25, 25, 110);
    glowGrad.addColorStop(0, palette.glow);
    glowGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glowGrad;
    ctx.fillRect(width - 140, 0, 140, 140);
    ctx.restore();

    // Borde exterior
    traceRoundedRect(ctx, 0.5, 0.5, width - 1, totalHeight - 1, cardRadius);
    ctx.strokeStyle = palette.border;
    ctx.lineWidth = 1;
    ctx.stroke();

    // ── CABECERA ──
    const headerY = padY;
    const iconSize = 20;
    drawReceiptHeaderIcon(ctx, padX, headerY + (headerContentH - iconSize) / 2, iconSize, palette.icon, isAvailableCard);

    const totalFont = '900 21px Outfit, system-ui, -apple-system, sans-serif';
    let totalW = 0;
    if (totalText) {
        ctx.font = totalFont;
        totalW = ctx.measureText(totalText).width + 14;
        ctx.fillStyle = palette.total;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(totalText, width - padX, headerY + headerContentH / 2);
    }

    const textStartX = padX + iconSize + 10;
    const titleMaxW = Math.max(80, width - padX - textStartX - totalW);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = '800 19px Outfit, system-ui, -apple-system, sans-serif';
    ctx.fillStyle = palette.title;
    ctx.fillText(truncateCanvasText(ctx, titleText, titleMaxW), textStartX, headerY + 2);

    if (badgeText) {
        ctx.font = '500 12px Inter, system-ui, -apple-system, sans-serif';
        const bw = ctx.measureText(badgeText).width + 16;
        const bh = 20;
        const by = headerY + 25;
        traceRoundedRect(ctx, textStartX, by, bw, bh, 10);
        ctx.fillStyle = palette.badgeBg;
        ctx.fill();
        ctx.strokeStyle = palette.badgeBorder;
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.fillStyle = palette.badgeText;
        ctx.textBaseline = 'middle';
        ctx.fillText(badgeText, textStartX + 8, by + bh / 2 + 0.5);
    }

    // Línea divisora de cabecera
    const headerLineY = padY + headerContentH + headerBottomPad;
    ctx.beginPath();
    ctx.moveTo(padX, headerLineY);
    ctx.lineTo(width - padX, headerLineY);
    ctx.strokeStyle = palette.divider;
    ctx.lineWidth = 1;
    ctx.stroke();

    // ── GRID DE PRODUCTOS ──
    const gridStartY = headerLineY + sectionGap;
    const itemRadius = 16;

    itemsData.forEach((item, idx) => {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const ix = padX + col * (colW + gridGap);
        const iy = gridStartY + row * (itemH + gridGap);

        traceRoundedRect(ctx, ix, iy, colW, itemH, itemRadius);
        ctx.fillStyle = palette.itemBg;
        ctx.fill();

        ctx.save();
        traceTopRoundedRect(ctx, ix, iy, colW, imgH, itemRadius);
        ctx.clip();
        ctx.fillStyle = palette.imgBg;
        ctx.fillRect(ix, iy, colW, imgH);
        if (item.img) {
            drawImageCover(ctx, item.img, ix, iy, colW, imgH);
        } else {
            drawNoImageIcon(ctx, ix + colW / 2, iy + imgH / 2 - 8, 28, palette.footerText);
            ctx.font = '500 11px Inter, system-ui, -apple-system, sans-serif';
            ctx.fillStyle = palette.footerText;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'top';
            ctx.fillText('Sin imagen', ix + colW / 2, iy + imgH / 2 + 12);
        }
        ctx.restore();

        const infoPad = 10;
        const infoTextMaxW = colW - infoPad * 2;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';

        ctx.font = '700 12.8px Inter, system-ui, -apple-system, sans-serif';
        ctx.fillStyle = palette.prodName;
        ctx.fillText(truncateCanvasText(ctx, item.name, infoTextMaxW), ix + infoPad, iy + imgH + 10);

        ctx.font = '800 16px Outfit, system-ui, -apple-system, sans-serif';
        ctx.fillStyle = palette.prodPrice;
        ctx.fillText(truncateCanvasText(ctx, item.price, infoTextMaxW), ix + infoPad, iy + imgH + 29);

        traceRoundedRect(ctx, ix + 0.5, iy + 0.5, colW - 1, itemH - 1, itemRadius);
        ctx.strokeStyle = palette.itemBorder;
        ctx.lineWidth = 1;
        ctx.stroke();
    });

    // ── PIE DE PÁGINA ──
    const footerLineY = gridStartY + gridH + sectionGap + 4;
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(padX, footerLineY);
    ctx.lineTo(width - padX, footerLineY);
    ctx.strokeStyle = palette.divider;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();

    const footerTextY = footerLineY + footerTopPad + footerH / 2;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.font = '500 11.2px Inter, system-ui, -apple-system, sans-serif';
    ctx.fillStyle = palette.footerText;
    ctx.fillText(dateText, padX, footerTextY);

    ctx.textAlign = 'right';
    ctx.font = '700 11.2px Outfit, system-ui, -apple-system, sans-serif';
    ctx.fillStyle = palette.footerBrand;
    const brandWidth = ctx.measureText(brandText).width;
    ctx.fillText(brandText, width - padX, footerTextY);
    drawBagIcon(ctx, width - padX - brandWidth - 15, footerTextY - 6, 11, palette.footerBrand);

    return canvas;
}
