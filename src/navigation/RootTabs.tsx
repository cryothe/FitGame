import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { StyleSheet, Text, View } from 'react-native'
import { ActiveWorkoutScreen } from '../screens/ActiveWorkoutScreen'
import { CollectionScreen } from '../screens/CollectionScreen'
import { DashboardScreen } from '../screens/DashboardScreen'
import { ExercisesScreen } from '../screens/ExercisesScreen'
import { HistoryScreen } from '../screens/HistoryScreen'
import { ProgressScreen } from '../screens/ProgressScreen'
import { colors } from '../theme'

const Tab = createBottomTabNavigator()

const ICONS: Record<string, string> = {
  Home: '⌂',
  Workout: '▶',
  Exercises: '☰',
  Progress: '↗',
  History: '◷',
  Collection: '◆',
}

function TabIcon({ name, focused }: { name: string; focused: boolean }) {
  return (
    <View style={styles.iconWrap}>
      <Text style={[styles.icon, focused && styles.iconOn]}>{ICONS[name] ?? '•'}</Text>
    </View>
  )
}

export function RootTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: styles.tabBar,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: styles.tabLabel,
        tabBarIcon: ({ focused }) => <TabIcon name={route.name} focused={focused} />,
      })}
    >
      <Tab.Screen name="Home" component={DashboardScreen} options={{ title: 'Home' }} />
      <Tab.Screen name="Workout" component={ActiveWorkoutScreen} options={{ title: 'Log' }} />
      <Tab.Screen name="Exercises" component={ExercisesScreen} options={{ title: 'Exercise' }} />
      <Tab.Screen name="Progress" component={ProgressScreen} options={{ title: 'Progress' }} />
      <Tab.Screen name="History" component={HistoryScreen} options={{ title: 'History' }} />
      <Tab.Screen name="Collection" component={CollectionScreen} options={{ title: 'Loot' }} />
    </Tab.Navigator>
  )
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: colors.bgElevated,
    borderTopColor: colors.line,
    borderTopWidth: 1,
    height: 60,
    paddingBottom: 6,
    paddingTop: 6,
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: '600',
  },
  iconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    color: colors.muted,
    fontSize: 16,
    fontWeight: '700',
  },
  iconOn: {
    color: colors.accent,
  },
})
