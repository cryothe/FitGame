import { useCallback, useState } from 'react'
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useFocusEffect } from '@react-navigation/native'
import { api, type InventoryItem } from '../api'
import { useAuth } from '../auth/AuthContext'
import { Card, PrimaryButton, RarityBadge, Screen, Subtitle, Title } from '../components/ui'
import { colors, rarityColor } from '../theme'

export function CollectionScreen() {
  const { token } = useAuth()
  const [items, setItems] = useState<InventoryItem[]>([])
  const [chests, setChests] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [lastDrop, setLastDrop] = useState<InventoryItem | null>(null)

  const load = useCallback(async () => {
    if (!token) return
    setLoading(true)
    try {
      const data = await api.inventory(token)
      setItems(data.items)
      setChests(data.chests)
    } finally {
      setLoading(false)
    }
  }, [token])

  useFocusEffect(
    useCallback(() => {
      load()
    }, [load]),
  )

  const unopened = chests.filter((c) => !c.openedAt)

  return (
    <Screen>
      <ScrollView showsVerticalScrollIndicator={false}>
        <Title>Collection</Title>
        <Subtitle>Rank-up chests and characterized gym loot.</Subtitle>

        {lastDrop ? (
          <Card style={{ borderColor: rarityColor[lastDrop.rarity] }}>
            <Text style={styles.dropTitle}>
              Got {lastDrop.name} {lastDrop.emoji}
            </Text>
            <RarityBadge rarity={lastDrop.rarity} />
            <Text style={styles.meta}>{lastDrop.description}</Text>
          </Card>
        ) : null}

        <Text style={styles.section}>Chests ({unopened.length} unopened)</Text>
        {unopened.length === 0 ? (
          <Card>
            <Text style={styles.meta}>Rank up an exercise to earn a chest.</Text>
          </Card>
        ) : (
          unopened.map((c) => (
            <Card key={c.id}>
              <Text style={styles.name}>Rank-up chest</Text>
              <Text style={styles.meta}>{c.reason}</Text>
              {c.exerciseName ? <Text style={styles.meta}>{c.exerciseName}</Text> : null}
              <View style={{ marginTop: 10 }}>
                <PrimaryButton
                  label="Open chest"
                  onPress={async () => {
                    if (!token) return
                    const result = await api.openChest(token, c.id)
                    setLastDrop(result.item)
                    setItems(result.inventory)
                    await load()
                  }}
                />
              </View>
            </Card>
          ))
        )}

        <Text style={styles.section}>Item catalog</Text>
        {loading ? (
          <ActivityIndicator color={colors.accent} />
        ) : (
          <View style={styles.grid}>
            {items.map((item) => (
              <View
                key={item.id}
                style={[styles.itemCard, !item.owned && styles.locked]}
              >
                <Text style={[styles.emoji, !item.owned && styles.silhouette]}>
                  {item.owned ? item.emoji : '⬛'}
                </Text>
                <Text style={[styles.itemName, !item.owned && { color: colors.muted }]}>
                  {item.owned ? item.name : '???'}
                </Text>
                <RarityBadge rarity={item.rarity} />
                <Text style={styles.qty}>{item.owned ? `×${item.quantity}` : 'Locked'}</Text>
              </View>
            ))}
          </View>
        )}
        <View style={{ height: 24 }} />
      </ScrollView>
    </Screen>
  )
}

const styles = StyleSheet.create({
  section: {
    color: colors.text,
    fontWeight: '800',
    fontSize: 16,
    marginTop: 8,
    marginBottom: 8,
  },
  name: { color: colors.text, fontWeight: '800', fontSize: 16 },
  meta: { color: colors.muted, fontSize: 12, marginTop: 4 },
  dropTitle: { color: colors.text, fontWeight: '700', fontSize: 17, marginBottom: 6 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  itemCard: {
    width: '47%',
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 12,
    alignItems: 'center',
  },
  locked: { opacity: 0.85 },
  emoji: { fontSize: 34, marginBottom: 6 },
  silhouette: { opacity: 0.35 },
  itemName: { color: colors.text, fontWeight: '700', textAlign: 'center', marginBottom: 4 },
  qty: { color: colors.muted, fontSize: 11, marginTop: 6, fontWeight: '700' },
})
