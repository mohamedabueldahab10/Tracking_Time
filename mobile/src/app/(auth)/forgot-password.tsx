import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { forgotPassword } from '../../api/client';
import { messageOf } from '../../api/errors';
import { Button } from '../../components/button';
import { Notice } from '../../components/notice';
import { TextField } from '../../components/text-field';
import { AuthScreen } from '../../features/auth/auth-screen';
import { emailError } from '../../features/auth/validate';

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState('');
  const [checked, setChecked] = useState(false);
  const send = useMutation({
    networkMode: 'always',
    mutationFn: () => forgotPassword(email.trim()),
  });
  const error = emailError(email);

  const submit = () => {
    setChecked(true);
    if (!error) send.mutate();
  };

  return (
    <AuthScreen canGoBack title="Reset password" text="We will email you a link to set a new one.">
      {send.isSuccess && <Notice tone="work" icon="check" text={send.data.message} />}
      {send.isError && <Notice tone="alert" icon="warning" text={messageOf(send.error)} />}
      <TextField
        label="Email"
        value={email}
        onChangeText={setEmail}
        error={checked ? error : undefined}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        onSubmitEditing={submit}
      />
      <Button label="Send reset link" loading={send.isPending} onPress={submit} />
    </AuthScreen>
  );
}
