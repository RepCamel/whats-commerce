import {api} from '../lib/api';
import {Credentials} from '@wc/shared';
import {Cell, FormSheet, formValue} from '@ex-operato/design-kit';

export function PasswordSheet(p: {open: boolean; onClose: () => void}) {
  return (
    <FormSheet
      open={p.open}
      title="Change Password"
      onClose={p.onClose}
      foot="Use at least 8 characters."
      onSubmit={async e => {
        const next = formValue(e, 'next');
        if (next !== formValue(e, 'confirm')) throw new Error("The new passwords don't match.");
        const check = Credentials.shape.password.safeParse(next);
        if (!check.success) throw new Error(check.error.issues[0].message);
        await api('/auth/password', {method: 'PUT', body: {current: formValue(e, 'current'), next}});
        p.onClose();
      }}
    >
      <Cell label="Current">
        <input name="current" type="password" autocomplete="current-password" required placeholder="Required" />
      </Cell>
      <Cell label="New">
        <input name="next" type="password" autocomplete="new-password" required placeholder="Required" />
      </Cell>
      <Cell label="Verify">
        <input name="confirm" type="password" autocomplete="new-password" required placeholder="Required" />
      </Cell>
    </FormSheet>
  );
}
