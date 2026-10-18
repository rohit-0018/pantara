// The old address's way back after an address change it did not make (26 N-4). The mail links here; nothing changes until the button is
// pressed, so a mail scanner opening the link does no harm. It asks for a password the account had, so the old mailbox alone cannot take
// an account its owner moved away from (28 K-1).
import { ActForm } from "@/ui/ActForm";
import { Field, Input } from "@/ui/prim";
import { EntryCard, entryForm } from "@/modules/accounts/ui/EntryCard";
import { undoEmailAction } from "@/app/_actions/auth";

export const metadata = { title: "Put your address back" };

export default async function UndoEmail({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return (
    <EntryCard title="This wasn't me" lead="Put your old address back on your Pantara account. Every device is signed out and the current password stops working; you then set a new one with a code sent to your address. Your second factor, if one is on, stays as it is.">
      <ActForm action={undoEmailAction} submit="Put my address back" tone="brand" className={entryForm}>
        <input type="hidden" name="token" value={token.slice(0, 200)} />
        <Field label="Your password: the one you have now, or the one you had before the change"><Input name="password" type="password" required autoComplete="current-password" maxLength={200} /></Field>
      </ActForm>
    </EntryCard>
  );
}
