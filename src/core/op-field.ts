// The form field that carries the per-form operation id (24 L-18). Its own file: ActForm (client) and core/op (server) both read it.
export const OP_FIELD = "_op";
/** The company a form was drawn for (27 P-1, P-2): the act refuses when the session acts as another one by the time it is sent. */
export const AS_FIELD = "__as";
