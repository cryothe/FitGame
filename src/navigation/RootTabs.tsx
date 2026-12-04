import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { Text } from 'react-native'
import { ActiveWorkoutScreen } from '../screens/ActiveWorkoutScreen'
import { CollectionScreen } from '../screens/CollectionScreen'
import { DashboardScreen } from '../screens/DashboardScreen'
import { ExercisesScreen } from '../screens/ExercisesScreen'
import { HistoryScreen } from '../screens/HistoryScreen'
import { ProgressScreen } from '../screens/ProgressScreen'
import { RoutinesScreen } from '../screens/RoutinesScreen'
import { colors } from '../theme'

const Tab = createBottomTabNavigator()

function TabLabel({ label, focused }: { label: string; focused: boolean }) {
  return (
    <Text style={{ color: focused ? colors.purpleBright : colors.muted, fontSize: 10, fontWeight: '700' }}>
      {label}
    </Text>
  )
}

export function RootTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: colors.bgElevated,
          borderTopColor: colors.line,
          height: 64,
          paddingBottom: 8,
          paddingTop: 8,
        },
        tabBarActiveTintColor: colors.purpleBright,
        tabBarInactiveTintColor: colors.muted,
      }}
    >
      <Tab.Screen
        name="Home"
        component={DashboardScreen}
        options={{ tabBarLabel: ({ focused }) => <TabLabel label="Home" focused={focused} />, tabBarIcon: () => null }}
      />
      <Tab.Screen
        name="Workout"
        component={ActiveWorkoutScreen}
        options={{ tabBarLabel: ({ focused }) => <TabLabel label="Workout" focused={focused} />, tabBarIcon: () => null }}
      />
      <Tab.Screen
        name="Routines"
        component={RoutinesScreen}
        options={{ tabBarLabel: ({ focused }) => <TabLabel label="Routines" focused={focused} />, tabBarIcon: () => null }}
      />
      <Tab.Screen
        name="Exercises"
        component={ExercisesScreen}
        options={{ tabBarLabel: ({ focused }) => <TabLabel label="Exercises" focused={focused} />, tabBarIcon: () => null }}
      />
      <Tab.Screen
        name="Progress"
        component={ProgressScreen}
        options={{ tabBarLabel: ({ focused }) => <TabLabel label="Progress" focused={focused} />, tabBarIcon: () => null }}
      />
      <Tab.Screen
        name="History"
        component={HistoryScreen}
        options={{ tabBarLabel: ({ focused }) => <TabLabel label="History" focused={focused} />, tabBarIcon: () => null }}
      />
      <Tab.Screen
        name="Collection"
        component={CollectionScreen}
        options={{ tabBarLabel: ({ focused }) => <TabLabel label="Loot" focused={focused} />, tabBarIcon: () => null }}
      />
    </Tab.Navigator>
  )
}
