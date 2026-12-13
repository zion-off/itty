const TextEdit = (() => {
    const DELETE = '\x7f';
    const between = (before, after) => {
        let common = 0;
        const limit = Math.min(before.length, after.length);
        while (common < limit && before[common] === after[common])
            common++;
        return DELETE.repeat(before.length - common) + after.slice(common);
    };
    return { between, DELETE };
})();
if (typeof module !== 'undefined')
    module.exports = TextEdit;
