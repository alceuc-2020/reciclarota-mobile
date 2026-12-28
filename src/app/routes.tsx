import { useCallback, useState } from 'react';
import {
	ActivityIndicator,
	Alert,
	FlatList,
	Platform,
	StyleSheet,
	Text,
	TouchableOpacity,
	View,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { PointCard } from '../components/PointCard';
import {
	collectionRepository,
	CollectionRecord,
} from '../database/collectionRepository';
import { CollectionPoint, useRouteStore } from '../states/useRouteStore';

export default function RoutesScreen() {
	const router = useRouter();
	const currentDriverCode = useRouteStore((state) => state.currentDriverCode);
	const setActiveRoute = useRouteStore((state) => state.setActiveRoute);
	const clearRoute = useRouteStore((state) => state.clearRoute);
	const logout = useRouteStore((state) => state.logout);

	const [points, setPoints] = useState<CollectionPoint[]>([]);
	const [loading, setLoading] = useState<boolean>(true);

	const loadRoutesFromDatabase = useCallback(async () => {
		if (!currentDriverCode) {
			setPoints([]);
			setLoading(false);
			return;
		}

		try {
			setLoading(true);
			// Garante tabela criada e 20 pontos iniciais para MOT-01 e MOT-02
			await collectionRepository.seedDefaultDrivers();
			// Caso seja outro código autorizado (ex: REC-102), garante a rota no SQLite
			await collectionRepository.seedDriverRoute(currentDriverCode);

			const records = await collectionRepository.findByDriver(currentDriverCode);
			const mappedPoints: CollectionPoint[] = records.map(
				(record: CollectionRecord) => ({
					id: String(record.point_id),
					name: record.point_name,
					status: record.status,
					weightKg: record.weight_kg,
				})
			);

			setPoints(mappedPoints);
			setActiveRoute({ points: mappedPoints });
		} catch (error) {
			console.error('Erro ao carregar pontos do SQLite:', error);
		} finally {
			setLoading(false);
		}
	}, [currentDriverCode, setActiveRoute]);

	// Recarrega do SQLite sempre que a tela entrar em foco (incluindo retorno de collection.tsx)
	useFocusEffect(
		useCallback(() => {
			loadRoutesFromDatabase();
		}, [loadRoutesFromDatabase])
	);

	const executeReset = async () => {
		if (!currentDriverCode) return;

		try {
			await collectionRepository.resetDriverDay(currentDriverCode);
			clearRoute();
			await loadRoutesFromDatabase();
		} catch (error) {
			console.error('Erro ao resetar rota no SQLite:', error);
		}
	};

	const handleResetDay = () => {
		const titulo = 'Iniciar novo dia';
		const mensagem =
			'Deseja apagar as coletas anteriores desta conta e deixar todos os pontos em aberto?';

		if (Platform.OS === 'web') {
			if (window.confirm(`${titulo}\n\n${mensagem}`)) {
				executeReset();
			}
			return;
		}

		Alert.alert(titulo, mensagem, [
			{ text: 'Cancelar', style: 'cancel' },
			{ text: 'Resetar', style: 'destructive', onPress: executeReset },
		]);
	};

	const handleLogout = () => {
		logout();
		if (router.canDismiss()) {
			router.dismissAll();
		} else {
			router.replace('/');
		}
	};

	return (
		<View style={styles.container}>
			<View style={styles.headerRow}>
				<View>
					<Text style={styles.title}>Pontos de coleta</Text>
					{currentDriverCode ? (
						<Text style={styles.driverLabel}>Motorista: {currentDriverCode}</Text>
					) : null}
				</View>

				<View style={styles.headerActions}>
					<TouchableOpacity style={styles.resetButton} onPress={handleResetDay}>
						<Text style={styles.resetButtonText}>Novo Dia</Text>
					</TouchableOpacity>

					<TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
						<Text style={styles.logoutButtonText}>Sair</Text>
					</TouchableOpacity>
				</View>
			</View>

			{loading && points.length === 0 ? (
				<View style={styles.loadingContainer}>
					<ActivityIndicator size="large" color="#16a34a" />
					<Text style={styles.loadingText}>Carregando pontos do SQLite...</Text>
				</View>
			) : (
				<FlatList
					data={points}
					extraData={points}
					keyExtractor={(point) => String(point.id)}
					renderItem={({ item }) => (
						<PointCard
							item={item as any}
							onPress={() =>
								router.push({
									pathname: '/collection',
									params: {
										id: String(item.id),
										name: item.name ? String(item.name) : '',
									},
								})
							}
						/>
					)}
					contentContainerStyle={points.length === 0 ? styles.emptyList : undefined}
					ListEmptyComponent={
						<Text style={styles.empty}>Nenhum ponto de coleta encontrado.</Text>
					}
				/>
			)}
		</View>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		padding: 16,
		backgroundColor: '#fff',
	},
	headerRow: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'center',
		marginBottom: 16,
	},
	headerActions: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 8,
	},
	title: {
		marginBottom: 4,
		fontSize: 24,
		fontWeight: 'bold',
	},
	driverLabel: {
		fontSize: 14,
		color: '#16a34a',
		fontWeight: '600',
	},
	resetButton: {
		backgroundColor: '#fee2e2',
		borderWidth: 1,
		borderColor: '#dc2626',
		paddingVertical: 8,
		paddingHorizontal: 12,
		borderRadius: 8,
	},
	resetButtonText: {
		color: '#dc2626',
		fontSize: 13,
		fontWeight: 'bold',
	},
	logoutButton: {
		backgroundColor: '#f3f4f6',
		borderWidth: 1,
		borderColor: '#9ca3af',
		paddingVertical: 8,
		paddingHorizontal: 12,
		borderRadius: 8,
	},
	logoutButtonText: {
		color: '#374151',
		fontSize: 13,
		fontWeight: 'bold',
	},
	loadingContainer: {
		flex: 1,
		justifyContent: 'center',
		alignItems: 'center',
		gap: 12,
	},
	loadingText: {
		color: '#4b5563',
		fontSize: 14,
	},
	emptyList: {
		flexGrow: 1,
		justifyContent: 'center',
	},
	empty: {
		color: '#666',
		textAlign: 'center',
	},
});
