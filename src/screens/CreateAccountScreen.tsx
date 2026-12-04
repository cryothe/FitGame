import { useState } from 'react'
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
} from 'react-native'
import { useAuth } from '../auth/AuthContext'
import { Field, PrimaryButton } from '../components/ui'
import { colors } from '../theme'

type Props = { onGoLogin: () => void }

export function CreateAccountScreen({ onGoLogin }: Props) {
  const { register } = useAuth()
  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function onSubmit() {
    setError(null)
    setSubmitting(true)
    try {
      await register(email.trim(), password, displayName.trim())
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not create account.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.wrap}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Text style={styles.brand}>
        Fit<Text style={styles.accent}>Game</Text>
      </Text>
      <Text style={styles.title}>Create account</Text>
      <Text style={styles.sub}>Your gym log, ranks, and loot start here.</Text>

      <Field value={displayName} onChangeText={setDisplayName} placeholder="Display name" />
      <Field
        value={email}
        onChangeText={setEmail}
        placeholder="Email"
        keyboardType="email-address"
      />
      <Field
        value={password}
        onChangeText={setPassword}
        placeholder="Password (6+ characters)"
        secureTextEntry
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {submitting ? (
        <ActivityIndicator color={colors.purpleBright} />
      ) : (
        <PrimaryButton label="Create account" onPress={onSubmit} />
      )}

      <Pressable onPress={onGoLogin} style={styles.switchWrap}>
        <Text style={styles.switchText}>
          Already have an account? <Text style={styles.link}>Log in</Text>
        </Text>
      </Pressable>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    backgroundColor: colors.bg,
  },
  brand: {
    fontSize: 40,
    fontWeight: '800',
    color: colors.text,
    letterSpacing: -1,
  },
  accent: { color: colors.purpleBright },
  title: {
    marginTop: 18,
    fontSize: 28,
    fontWeight: '800',
    color: colors.text,
  },
  sub: { color: colors.muted, marginTop: 6, marginBottom: 22 },
  error: { color: colors.danger, marginBottom: 10, fontWeight: '600' },
  switchWrap: { marginTop: 22, alignItems: 'center' },
  switchText: { color: colors.muted },
  link: { color: colors.purpleBright, fontWeight: '700' },
})
