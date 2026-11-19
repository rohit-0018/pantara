// The model pick's cookie and credit weighing, free of env so the Studio's client code can share them (review 2026-11-17).
export const MODEL_COOKIE = "pantara_model";

/** A price weighed by the picked model, rounded as metered() charges it: 10 × 1.1 is 11, and 0 stays 0. */
export const weighed = (price: number, times = 1): number => Math.ceil(Math.round(price * times * 1e6) / 1e6);
