const MenuSide = Object.freeze({ below: 'below', above: 'above' });
const MenuPlacement = (() => {
    const HALF = 2;
    const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
    const compute = ({ anchor, bounds, menu, gap }) => {
        const roomBelow = bounds.bottom - (anchor.bottom + gap);
        const roomAbove = anchor.top - gap - bounds.top;
        const side = roomBelow >= menu.height || roomBelow >= roomAbove ? MenuSide.below : MenuSide.above;
        const width = Math.min(menu.width, bounds.right - bounds.left);
        const centerX = (anchor.left + anchor.right) / HALF;
        const left = clamp(centerX - width / HALF, bounds.left, bounds.right - width);
        return {
            side,
            left,
            edge: side === MenuSide.below ? anchor.bottom + gap : anchor.top - gap,
            maxHeight: Math.max(0, side === MenuSide.below ? roomBelow : roomAbove),
            originX: clamp(centerX - left, 0, width),
        };
    };
    return { compute };
})();
if (typeof module !== 'undefined')
    module.exports = MenuPlacement;
