/** Linkovi iz emaila imaju token iza znaka #, da ne bi ostao u logovima servera. */
export const tokenFrom = (hash) => new URLSearchParams(hash.slice(1)).get('token')
