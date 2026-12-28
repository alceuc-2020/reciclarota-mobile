import React, { useEffect, useState } from 'react';
import {
	Alert,
	Platform,
	StyleSheet,
	Text,
	TextInput,
	TouchableOpacity,
	View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { collectionRepository } from '../database/collectionRepository';
import { useRouteStore } from '../states/useRouteStore';

export default function CollectionScreen() {
	const router = useRouter();
	const { id, name } = useLocalSearchParams<{
		id?: string | string[];
		name?: string | string[];
	}>();
	const pointId = Array.isArray(id) ? id[0] : id;
	const paramName = Array.isArray(name) ? name[0] : name;

	const activeRoute = useRouteStore((state) => state.activeRoute);
	const currentDriverCode = useRouteStore((state) => state.currentDriverCode);
	const updatePointStatus = useRouteStore((state) => state.updatePointStatus);

	const storePoint = activeRoute?.points.find(
		(p) => String(p.id) === String(pointId)
	);

	const [pointName, setPointName] = useState<string>(
		storePoint?.name ? String(storePoint.name) : paramName ?? ''
	);
	const [weight, setWeight] = useState<number>(
		typeof storePoint?.weightKg === 'number' && storePoint.weightKg > 0
			? storePoint.weightKg
			: 45
	);
	const [error, setError] = useState('');
	const [saving, setSaving] = useState(false);

	useEffect(() => {
		let isMounted = true;

		async function loadPointFromDatabase() {
			if (!currentDriverCode || !pointId) return;

			try {
				const records = await collectionRepository.findByDriver(currentDriverCode);
				const found = records.find(
					(record) => String(record.point_id) === String(pointId)
				);

				if (found && isMounted) {
					setPointName(found.point_name);
					if (found.weight_kg > 0) {
						setWeight(found.weight_kg);
					}
				}
			} catch (err) {
				console.error('Erro ao buscar ponto no SQLite:', err);
			}
		}

		loadPointFromDatabase();

		return () => {
			isMounted = false;
		};
	}, [currentDriverCode, pointId]);

	const showAlert = (title: string, mensagem: string) => {
		if (Platform.OS === 'web') {
			window.alert(`${title}\n\n${mensagem}`);
		} else {
			Alert.alert(title, mensagem);
		}
	};

	const handleIncrease = () => {
		setError('');
		setWeight((prev) => prev + 5);
	};

	const handleDecrease = () => {
		setError('');
		setWeight((prev) => (prev > 5 ? prev - 5 : 0));
	};

	const handleConfirm = async () => {
		if (!currentDriverCode) {
			const mensagem = 'Nenhum motorista autenticado. Faça login novamente.';
			setError(mensagem);
			showAlert('Erro', mensagem);
			return;
		}

		if (!pointId) {
			const mensagem = 'Ponto de coleta não encontrado na rota ativa.';
			setError(mensagem);
			showAlert('Erro', mensagem);
			return;
		}

		if (!Number.isFinite(weight) || weight <= 0) {
			const mensagem = 'Informe um peso válido maior que 0 kg para concluir a coleta.';
			setError(mensagem);
			showAlert('Atenção', mensagem);
			return;
		}

		try {
			setSaving(true);
			setError('');

			await collectionRepository.updateCollection(
				currentDriverCode,
				String(pointId),
				'COMPLETED',
				weight
			);

			updatePointStatus(String(pointId), 'COMPLETED', weight);

			showAlert(
				'Sucesso!',
				`Coleta do ponto #${pointId} (${weight} kg) salva no SQLite para ${currentDriverCode}.`
			);

			if (router.canGoBack()) {
				router.back();
			} else {
				router.replace('/routes');
			}
		} catch (err) {
			console.error('Erro ao salvar coleta no SQLite:', err);
			const mensagem = 'Não foi possível salvar a coleta no banco de dados local.';
			setError(mensagem);
			showAlert('Erro', mensagem);
		} finally {
			setSaving(false);
		}
	};

	return (
		<View style={styles.container}>
			<Text style={styles.title}>Registrar coleta</Text>
			{pointName ? <Text style={styles.pointName}>{pointName}</Text> : null}
			<Text style={styles.label}>Informe o peso coletado</Text>

			<View style={styles.stepperContainer}>
				<TouchableOpacity
					style={styles.stepButton}
					onPress={handleDecrease}
					accessibilityLabel="Diminuir peso"
					disabled={saving}
				>
					<Text style={styles.stepButtonText}>−</Text>
				</TouchableOpacity>

				<View style={[styles.weightDisplay, error ? styles.weightDisplayError : null]}>
					<TextInput
						style={styles.weightInput}
						value={String(weight)}
						onChangeText={(value) => {
							setError('');
							const parsed = Number.parseInt(value.replace(/[^0-9]/g, ''), 10);
							setWeight(Number.isNaN(parsed) ? 0 : Math.max(0, parsed));
						}}
						keyboardType="numeric"
						accessibilityLabel="Peso em quilogramas"
						editable={!saving}
					/>
					<Text style={styles.unitText}>kg</Text>
				</View>

				<TouchableOpacity
					style={styles.stepButton}
					onPress={handleIncrease}
					accessibilityLabel="Aumentar peso"
					disabled={saving}
				>
					<Text style={styles.stepButtonText}>+</Text>
				</TouchableOpacity>
			</View>

			{error ? <Text style={styles.errorText}>{error}</Text> : null}

			<View style={styles.presetsContainer}>
				{[5, 15, 30, 45].map((preset) => {
					const isActive = weight === preset;
					return (
						<TouchableOpacity
							key={preset}
							style={[styles.presetChip, isActive && styles.presetChipActive]}
							onPress={() => {
								setError('');
								setWeight(preset);
							}}
							disabled={saving}
						>
							<Text
								style={[styles.presetText, isActive && styles.presetTextActive]}
							>
								{preset} kg
							</Text>
						</TouchableOpacity>
					);
				})}
			</View>

			<TouchableOpacity
				style={[styles.button, saving && styles.buttonDisabled]}
				onPress={handleConfirm}
				disabled={saving}
			>
				<Text style={styles.buttonText}>
					{saving ? 'Salvando...' : 'Confirmar coleta'}
				</Text>
			</TouchableOpacity>
		</View>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		padding: 24,
		backgroundColor: '#ffffff',
		justifyContent: 'center',
	},
	title: {
		fontSize: 20,
		fontWeight: 'bold',
		color: '#16a34a',
		marginBottom: 8,
		textAlign: 'center',
	},
	pointName: {
		fontSize: 15,
		fontWeight: '600',
		color: '#1f2937',
		marginBottom: 16,
		textAlign: 'center',
	},
	label: {
		fontSize: 14,
		fontWeight: '600',
		color: '#374151',
		marginBottom: 12,
		textAlign: 'center',
	},
	stepperContainer: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		marginBottom: 12,
	},
	stepButton: {
		backgroundColor: '#e5e7eb',
		paddingVertical: 14,
		paddingHorizontal: 20,
		borderRadius: 8,
	},
	stepButtonText: {
		fontSize: 16,
		fontWeight: 'bold',
		color: '#1f2937',
	},
	weightDisplay: {
		flexDirection: 'row',
		alignItems: 'center',
		borderWidth: 2,
		borderColor: '#16a34a',
		borderRadius: 8,
		paddingHorizontal: 16,
		paddingVertical: 8,
		backgroundColor: '#f0fdf4',
	},
	weightDisplayError: {
		borderColor: '#dc2626',
		backgroundColor: '#fef2f2',
	},
	weightInput: {
		fontSize: 28,
		fontWeight: 'bold',
		color: '#15803d',
		textAlign: 'center',
		minWidth: 60,
	},
	unitText: {
		fontSize: 20,
		fontWeight: 'bold',
		color: '#15803d',
		marginLeft: 4,
	},
	errorText: {
		color: '#dc2626',
		fontSize: 13,
		fontWeight: 'bold',
		textAlign: 'center',
		marginBottom: 12,
	},
	presetsContainer: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		gap: 8,
		marginBottom: 24,
	},
	presetChip: {
		flex: 1,
		paddingVertical: 10,
		borderRadius: 8,
		borderWidth: 1,
		borderColor: '#d1d5db',
		backgroundColor: '#f9fafb',
		alignItems: 'center',
	},
	presetChipActive: {
		borderColor: '#16a34a',
		backgroundColor: '#dcfce7',
	},
	presetText: {
		fontSize: 14,
		fontWeight: '600',
		color: '#374151',
	},
	presetTextActive: {
		color: '#15803d',
		fontWeight: 'bold',
	},
	button: {
		backgroundColor: '#16a34a',
		padding: 16,
		borderRadius: 8,
		alignItems: 'center',
	},
	buttonDisabled: {
		opacity: 0.7,
	},
	buttonText: {
		color: '#ffffff',
		fontSize: 16,
		fontWeight: 'bold',
	},
});
