import { NavigationContainer, DarkTheme } from '@react-navigation/native'
import { StatusBar } from 'expo-status-bar'
import { useState } from 'react'
import { ActivityIndicator, SafeAreaView, StyleSheet } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { AuthProvider, useAuth } from './src/auth/AuthContext'
import { RootTabs } from './src/navigation/RootTabs'
import { CreateAccountScreen } from './src/screens/CreateAccountScreen'
import { LoginScreen } from './src/screens/LoginScreen'
import { colors } from './src/theme'

type AuthPage = 'login' | 'create'

const navTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: colors.bg,
    card: colors.bgElevated,
    text: colors.text,
    border: colors.line,
    primary: colors.purple,
  },
}

function Root() {
  const { user, booting } = useAuth()
  const [authPage, setAuthPage] = useState<AuthPage>('login')

  if (booting) {
    return (
      <SafeAreaView style={styles.boot}>
        <ActivityIndicator color={colors.purpleBright} size="large" />
      </SafeAreaView>
    )
  }

  if (!user) {
    if (authPage === 'create') {
      return <CreateAccountScreen onGoLogin={() => setAuthPage('login')} />
    }
    return <LoginScreen onGoCreate={() => setAuthPage('create')} />
  }

  return (
    <NavigationContainer theme={navTheme}>
      <RootTabs />
    </NavigationContainer>
  )
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="light" />
        <Root />
      </AuthProvider>
    </SafeAreaProvider>
  )
}

const styles = StyleSheet.create({
  boot: {
    flex: 1,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
})
