/** Uniform return shape for server actions used with useActionState. */
export type ActionState = {
  ok?: boolean;
  error?: string;
  fieldErrors?: Record<string, string[] | undefined>;
  message?: string;
};

export const initialActionState: ActionState = {};
