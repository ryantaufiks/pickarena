/** Uniform return shape for server actions used with useActionState. */
export type ActionState = {
  ok?: boolean;
  error?: string;
  fieldErrors?: Record<string, string[] | undefined>;
  message?: string;
  /** One-time value to show the admin (e.g. a generated temporary password). Never logged. */
  secret?: string;
  /** Small extra payload for the client, e.g. the id of a created record. */
  data?: Record<string, string>;
};

export const initialActionState: ActionState = {};
