import test from 'node:test';
import assert from 'node:assert';

test('between sends only the appended text when the value extends the original', () => {
  assert.strictEqual(TextEdit.between('hel', 'hello '), 'lo ');
  assert.strictEqual(TextEdit.between('', 'hi'), 'hi');
});

test('between deletes the replaced tail before sending the replacement', () => {
  assert.strictEqual(TextEdit.between('teh', 'the '), '\x7f\x7fhe ');
});

test('between deletes one character for one removed character', () => {
  assert.strictEqual(TextEdit.between('hel', 'he'), '\x7f');
});

test('between is empty when nothing changed', () => {
  assert.strictEqual(TextEdit.between('abc', 'abc'), '');
});
