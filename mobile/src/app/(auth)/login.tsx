import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { login } from '../../api/client';
import { messageOf } from '../../api/errors';
import { Button } from '../../components/button';
import { Notice } from '../../components/notice';
import { TextField } from '../../components/text-field';
import { AuthScreen } from '../../features/auth/auth-screen';
import { openSession, useSession } from '../../features/auth/session';
import { emailError } from '../../features/auth/validate';

export default function LoginScreen() {
  const { expired } = useSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [checked, setChecked] = useState(false);

  const signIn = useMutation({
    networkMode: 'always',
    mutationFn: async () => openSession(await login(email.trim(), password)),
  });
  const errors = {
    email: emailError(email),
    password: password ? undefined : 'Enter your password',
  };

  const submit = () => {
    setChecked(true);
    if (!errors.email && !errors.password) signIn.mutate();
  };

  return (
    <AuthScreen title="Sign in" text="Clock in, take breaks and see your shifts.">
      {expired && !signIn.isError && (
        <Notice
          tone="pause"
          icon="warning"
          text="Your session has ended. Your clock keeps running on the server."
        />
      )}
      {signIn.isError && <Notice tone="alert" icon="warning" text={messageOf(signIn.error)} />}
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
        label="Password"
        value={password}
        onChangeText={setPassword}
        error={checked ? errors.password : undefined}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="current-password"
        onSubmitEditing={submit}
      />
      <Button label="Sign in" loading={signIn.isPending} onPress={submit} />
      <Button
        variant="plain"
        label="Forgot password?"
        onPress={() => router.push('/forgot-password')}
      />
      <Button
        variant="plain"
        label="Create an account"
        onPress={() => router.push('/register')}
      />
    </AuthScreen>
  );
}
