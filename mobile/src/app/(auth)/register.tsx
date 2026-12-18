import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { register } from '../../api/client';
import { messageOf } from '../../api/errors';
import { Button } from '../../components/button';
import { Notice } from '../../components/notice';
import { TextField } from '../../components/text-field';
import { AuthScreen } from '../../features/auth/auth-screen';
import { openSession } from '../../features/auth/session';
import { emailError, passwordError } from '../../features/auth/validate';

export default function RegisterScreen() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [checked, setChecked] = useState(false);

  const signUp = useMutation({
    networkMode: 'always',
    mutationFn: async () => {
      const result = await register(name.trim(), email.trim(), password);
      if (result.session) await openSession(result.session);
      return result;
    },
  });
  const errors = {
    name: name.trim() ? undefined : 'Enter your name',
    email: emailError(email),
    password: passwordError(password),
  };

  const submit = () => {
    setChecked(true);
    if (!errors.name && !errors.email && !errors.password) signUp.mutate();
  };

  return (
    <AuthScreen canGoBack title="Create an account" text="Your manager plans your shifts after.">
      {signUp.data?.needs_confirmation && (
        <Notice
          tone="work"
          icon="check"
          text="Check your email and open the link in it. Then come back and sign in."
        />
      )}
      {signUp.isError && <Notice tone="alert" icon="warning" text={messageOf(signUp.error)} />}
      <TextField
        label="Name"
        value={name}
        onChangeText={setName}
        error={checked ? errors.name : undefined}
        autoComplete="name"
        maxLength={100}
      />
      <TextField
        label="Email"
        value={email}
        onChangeText={setEmail}
        error={checked ? errors.email : undefined}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
      />
      <TextField
        label="Password (at least 8 characters)"
        value={password}
        onChangeText={setPassword}
        error={checked ? errors.password : undefined}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
        maxLength={72}
        onSubmitEditing={submit}
      />
      <Button label="Create account" loading={signUp.isPending} onPress={submit} />
    </AuthScreen>
  );
}
