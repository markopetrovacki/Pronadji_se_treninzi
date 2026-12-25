const LETTERS = { č: 'c', ć: 'c', š: 's', ž: 'z', đ: 'd' }

/** Za pretragu: „Đorđević“ se nalazi i kada neko upiše „djordjevic“ ili „dordevic“ */
export const plain = (text) =>
  text.toLowerCase().replace(/[čćšžđ]/g, (letter) => LETTERS[letter]).replaceAll('dj', 'd').trim()
