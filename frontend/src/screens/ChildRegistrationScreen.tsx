import React, { useState } from "react";
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    ScrollView,
    Alert,
    Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import DateTimePicker, { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { API_URL } from "../api/config";
import { allergyRecords, type Allergy } from "../utils/allergies";
import ScreenBackground from '../components/ScreenBackground';
import { COLORS, SHADOWS } from '../theme';
import { getPenguinAvatar, PenguinAvatarArt, PenguinAvatarPicker } from '../components/PenguinAvatar';

// Datos del hijo que recibe el modo edición (los devuelve GET /child/:id).
type EditableChild = {
    id: number;
    name: string;
    surname?: string | null;
    birthDate: string;
    sex?: "MALE" | "FEMALE" | null;
    bloodGroup?: string | null;
    allergies?: string | null;
    avatarUrl?: string | null;
};

type RegistroHijoParams = {
    RegistroHijo: { userId?: number; child?: EditableChild };
};

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

const SEX_OPTIONS = [
    { value: "MALE", label: "Masculino", icon: "male" },
    { value: "FEMALE", label: "Femenino", icon: "female" },
] as const;

type Sex = (typeof SEX_OPTIONS)[number]["value"];

// Campos del mockup: pastillas blancas sin borde con una sombra muy suave (SHADOWS.field)
const inputClass =
    "bg-nanny-card rounded-full px-6 py-4 font-figtree text-[16px] text-nanny-text";

function SectionTitle({ children }: { children: string }) {
    return (
        <Text className="mt-7 mb-3 font-figtree-medium text-[17px] text-nanny-text">
            {children}
        </Text>
    );
}

function Label({ children }: { children: string }) {
    return <Text className="mt-4 mb-2 font-figtree text-[15px] text-nanny-muted">{children}</Text>;
}

// Campo de texto con botón "+" que va acumulando elementos en una lista
function TagListInput({
    placeholder,
    items,
    onChange,
}: {
    placeholder: string;
    items: string[];
    onChange: (items: string[]) => void;
}) {
    const [text, setText] = useState("");

    const add = () => {
        const value = text.trim();
        if (!value) return;
        onChange([...items, value]);
        setText("");
    };

    return (
        <View>
            <View className="flex-row gap-3">
                <TextInput
                    className={`flex-1 ${inputClass}`}
                    style={SHADOWS.field}
                    placeholder={placeholder}
                    placeholderTextColor="#9E9EA3"
                    value={text}
                    onChangeText={setText}
                    onSubmitEditing={add}
                />
                <TouchableOpacity
                    onPress={add}
                    className="w-14 bg-nanny-card rounded-2xl items-center justify-center"
                    style={SHADOWS.field}
                    accessibilityRole="button"
                    accessibilityLabel="Añadir"
                >
                    <Ionicons name="add" size={24} color="#1C1C1E" />
                </TouchableOpacity>
            </View>
            {items.length > 0 && (
                <View className="flex-row flex-wrap gap-2 mt-3">
                    {items.map((item, i) => (
                        <TouchableOpacity
                            key={`${item}-${i}`}
                            onPress={() => onChange(items.filter((_, idx) => idx !== i))}
                            className="bg-white/80 rounded-full px-3 py-1"
                        >
                            <Text className="text-nanny-text text-body">{item} ✕</Text>
                        </TouchableOpacity>
                    ))}
                </View>
            )}
        </View>
    );
}

type MedicineDraft = { name: string; dosage: string };

// Igual que TagListInput pero cada elemento lleva nombre y dosis (obligatorias en el backend)
function MedicineListInput({
    items,
    onChange,
}: {
    items: MedicineDraft[];
    onChange: (items: MedicineDraft[]) => void;
}) {
    const [name, setName] = useState("");
    const [dosage, setDosage] = useState("");

    const add = () => {
        if (!name.trim() || !dosage.trim()) return;
        onChange([...items, { name: name.trim(), dosage: dosage.trim() }]);
        setName("");
        setDosage("");
    };

    return (
        <View>
            <View className="flex-row gap-3">
                <TextInput
                    className={`flex-1 ${inputClass}`}
                    style={SHADOWS.field}
                    placeholder="Medicamento"
                    placeholderTextColor="#9E9EA3"
                    value={name}
                    onChangeText={setName}
                />
                <TextInput
                    className={`w-28 ${inputClass}`}
                    style={SHADOWS.field}
                    placeholder="Dosis"
                    placeholderTextColor="#9E9EA3"
                    value={dosage}
                    onChangeText={setDosage}
                    onSubmitEditing={add}
                />
                <TouchableOpacity
                    onPress={add}
                    className="w-14 bg-nanny-card rounded-2xl items-center justify-center"
                    style={SHADOWS.field}
                    accessibilityRole="button"
                    accessibilityLabel="Añadir"
                >
                    <Ionicons name="add" size={24} color="#1C1C1E" />
                </TouchableOpacity>
            </View>
            {items.length > 0 && (
                <View className="flex-row flex-wrap gap-2 mt-3">
                    {items.map((item, i) => (
                        <TouchableOpacity
                            key={`${item.name}-${i}`}
                            onPress={() => onChange(items.filter((_, idx) => idx !== i))}
                            className="bg-white/80 rounded-full px-3 py-1"
                        >
                            <Text className="text-nanny-text text-body">
                                {item.name} · {item.dosage} ✕
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>
            )}
        </View>
    );
}

export default function ChildRegistrationScreen() {
    const route = useRoute<RouteProp<RegistroHijoParams, "RegistroHijo">>();
    const navigation = useNavigation<any>();
    const insets = useSafeAreaInsets();
    const userId = route.params?.userId;
    const editingChild = route.params?.child;
    const isEditing = !!editingChild;
    // Alergias ya guardadas (con su gravedad) para no perderla al editar
    const existingAllergies: Allergy[] = allergyRecords(editingChild?.allergies);

    const [name, setName] = useState(editingChild?.name ?? "");
    const [surname, setSurname] = useState(editingChild?.surname ?? "");
    const [birthDate, setBirthDate] = useState<Date | null>(
        editingChild ? new Date(editingChild.birthDate) : null,
    );
    const [showIosPicker, setShowIosPicker] = useState(false);
    const [sex, setSex] = useState<Sex | null>(editingChild?.sex ?? null);
    const [bloodGroup, setBloodGroup] = useState<string | null>(editingChild?.bloodGroup ?? null);
    const [weight, setWeight] = useState("");
    const [height, setHeight] = useState("");
    const [allergies, setAllergies] = useState<string[]>(existingAllergies.map((a) => a.name));
    const [conditions, setConditions] = useState<string[]>([]);
    const [vaccines, setVaccines] = useState<string[]>([]);
    const [medicines, setMedicines] = useState<MedicineDraft[]>([]);
    const [saving, setSaving] = useState(false);
    const [avatarUrl, setAvatarUrl] = useState<string | null>(editingChild?.avatarUrl ?? null);
    const [avatarPickerOpen, setAvatarPickerOpen] = useState(false);
    const [initialEditValues] = useState(() => JSON.stringify({
        name: editingChild?.name ?? '',
        surname: editingChild?.surname ?? '',
        birthDate: editingChild?.birthDate ? new Date(editingChild.birthDate).toISOString().slice(0, 10) : null,
        sex: editingChild?.sex ?? null,
        bloodGroup: editingChild?.bloodGroup ?? null,
        allergies: existingAllergies.map((a) => a.name),
        avatarUrl: editingChild?.avatarUrl ?? null,
    }));

    const formatDate = (d: Date) =>
        d.toLocaleDateString("es-ES", { day: "2-digit", month: "2-digit", year: "numeric" });

    const openDatePicker = () => {
        const current = birthDate ?? new Date();
        if (Platform.OS === "android") {
            DateTimePickerAndroid.open({
                value: current,
                mode: "date",
                maximumDate: new Date(),
                onChange: (_, selected) => selected && setBirthDate(selected),
            });
        } else {
            setShowIosPicker((v) => !v);
        }
    };

    const isValid = name.trim().length > 0 && birthDate !== null && sex !== null;
    const hasChanges = !isEditing || JSON.stringify({
        name,
        surname,
        birthDate: birthDate ? birthDate.toISOString().slice(0, 10) : null,
        sex,
        bloodGroup,
        allergies,
        avatarUrl,
    }) !== initialEditValues;

    const handleSave = async () => {
        if (saving) return;
        if (!name.trim()) {
            Alert.alert("Campo obligatorio", "El nombre es obligatorio.");
            return;
        }
        if (!isValid) return;
        if (!isEditing && !userId) {
            Alert.alert(
                "Falta el usuario",
                "No se ha indicado a qué usuario pertenece el niño/a.",
            );
            return;
        }

        setSaving(true);
        try {
            const basicData = {
                name: name.trim(),
                surname: surname.trim() || undefined,
                birthDate: birthDate!.toISOString(),
                sex,
                bloodGroup: bloodGroup ?? undefined,
                // Solo se envía si se ha elegido un avatar (sin elegir se conserva el que hubiera)
                avatarUrl: getPenguinAvatar(avatarUrl) ? avatarUrl : undefined,
            };

            const response = isEditing
                ? await fetch(`${API_URL}/child/${editingChild!.id}`, {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        ...basicData,
                        // Se conserva la gravedad y las notas de las alergias que no se han tocado
                        allergies: JSON.stringify(
                            allergies.map(
                                (allergyName) =>
                                    existingAllergies.find((a) => a.name === allergyName) ?? {
                                        name: allergyName,
                                        severity: "moderada",
                                    },
                            ),
                        ),
                    }),
                })
                : await fetch(`${API_URL}/child`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        ...basicData,
                        allergies: allergies.length ? allergies.join(", ") : undefined,
                        parentId: userId, // el DTO del backend lo llama parentId
                        weight: weight ? parseFloat(weight) : undefined,
                        height: height ? parseFloat(height) : undefined,
                        diseases: conditions.length ? conditions : undefined,
                        vaccines: vaccines.length ? vaccines.map((v) => ({ name: v })) : undefined,
                        medicines: medicines.length ? medicines : undefined,
                    }),
                });
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            navigation.goBack();
        } catch (error) {
            console.error("Error guardando hijo:", error);
            Alert.alert("Error", "No se pudo guardar. Inténtalo de nuevo.");
        } finally {
            setSaving(false);
        }
    };

    return (
        <View className="flex-1" style={{ paddingTop: insets.top, backgroundColor: COLORS.background }}>
            <ScreenBackground />
            {/* Cabecera */}
            <View className="flex-row items-center justify-between px-6 pb-2 pt-5">
                <TouchableOpacity onPress={() => navigation.goBack()} accessibilityRole="button">
                    <Text className="font-figtree text-[16px] text-nanny-text">Cancelar</Text>
                </TouchableOpacity>
                <Text className="font-figtree-medium text-[22px] text-nanny-text">{isEditing ? "Editar niño/a" : "Añadir niño/a"}</Text>
                <TouchableOpacity onPress={handleSave} disabled={saving || !isValid || !hasChanges} accessibilityRole="button" accessibilityState={{ disabled: saving || !isValid || !hasChanges }}>
                    <Text
                        className={`font-figtree-medium text-[16px] ${isValid && hasChanges ? "text-nanny-text" : "text-nanny-subtle"}`}
                    >
                        Guardar
                    </Text>
                </TouchableOpacity>
            </View>

            <ScrollView
                contentContainerStyle={{
                    paddingHorizontal: 24,
                    paddingBottom: insets.bottom + 48,
                }}
                keyboardShouldPersistTaps="handled"
            >
                {/* Avatar: se toca para elegir uno de los pingüinos */}
                <View className="mt-6 items-center">
                    <TouchableOpacity
                        onPress={() => setAvatarPickerOpen(true)}
                        activeOpacity={0.8}
                        accessibilityRole="button"
                        accessibilityLabel="Cambiar imagen"
                    >
                        {getPenguinAvatar(avatarUrl) ? (
                            <PenguinAvatarArt avatar={getPenguinAvatar(avatarUrl)!} size={104} />
                        ) : (
                            <View className="h-[104px] w-[104px] items-center justify-center rounded-full bg-nanny-placeholder">
                                <Ionicons name="happy-outline" size={44} color="#ffffff" />
                            </View>
                        )}
                        <View
                            className="absolute bottom-0 right-0 h-8 w-8 items-center justify-center rounded-full bg-white"
                            style={SHADOWS.field}
                        >
                            <Ionicons name="pencil" size={15} color="#1C1C1E" />
                        </View>
                    </TouchableOpacity>
                    <Text className="mt-2 font-figtree text-[14px] text-nanny-muted">Cambiar imagen</Text>
                </View>
                <PenguinAvatarPicker
                    visible={avatarPickerOpen}
                    selected={avatarUrl}
                    onSelect={setAvatarUrl}
                    onClose={() => setAvatarPickerOpen(false)}
                />

                <SectionTitle>Datos básicos</SectionTitle>

                <Label>Nombre *</Label>
                <TextInput
                    className={inputClass}
                    style={SHADOWS.field}
                    placeholder="Nombre"
                    placeholderTextColor="#9E9EA3"
                    value={name}
                    onChangeText={setName}
                />

                <Label>Apellidos</Label>
                <TextInput
                    className={inputClass}
                    style={SHADOWS.field}
                    placeholder="Apellidos"
                    placeholderTextColor="#9E9EA3"
                    value={surname}
                    onChangeText={setSurname}
                />

                <Label>Fecha de nacimiento *</Label>
                <TouchableOpacity
                    onPress={openDatePicker}
                    className={`flex-row items-center justify-between ${inputClass}`}
                    style={SHADOWS.field}
                >
                    <Text className={birthDate ? "text-body text-nanny-text" : "text-body text-nanny-subtle"}>
                        {birthDate ? formatDate(birthDate) : "dd/mm/aaaa"}
                    </Text>
                    <Ionicons name="calendar-outline" size={20} color="#1C1C1E" />
                </TouchableOpacity>
                {Platform.OS === "ios" && showIosPicker && (
                    <DateTimePicker
                        value={birthDate ?? new Date()}
                        mode="date"
                        display="inline"
                        maximumDate={new Date()}
                        onChange={(_, selected) => selected && setBirthDate(selected)}
                    />
                )}

                <Label>Género *</Label>
                <View className="flex-row gap-4">
                    {SEX_OPTIONS.map((option) => {
                        const selected = sex === option.value;
                        return (
                            <TouchableOpacity
                                key={option.value}
                                onPress={() => setSex(option.value)}
                                className={`flex-1 flex-row items-center justify-center gap-3 py-4 rounded-full ${selected
                                        ? "bg-nanny-selected"
                                        : "bg-nanny-card"
                                    }`}
                                style={SHADOWS.field}
                                accessibilityRole="radio"
                                accessibilityState={{ selected }}
                            >
                                <Ionicons
                                    name={option.icon}
                                    size={18}
                                    color="#1C1C1E"
                                />
                                <Text
                                    className={`font-figtree text-[16px] text-nanny-text`}
                                >
                                    {option.label}
                                </Text>
                            </TouchableOpacity>
                        );
                    })}
                </View>

                <Label>Grupo sanguíneo</Label>
                <View className="flex-row flex-wrap gap-2">
                    {BLOOD_GROUPS.map((group) => {
                        const selected = bloodGroup === group;
                        return (
                            <TouchableOpacity
                                key={group}
                                onPress={() => setBloodGroup(selected ? null : group)}
                                className={`px-5 py-2.5 rounded-full ${selected
                                        ? "bg-nanny-selected"
                                        : "bg-nanny-card"
                                    }`}
                                style={SHADOWS.field}
                            >
                                <Text
                                    className={`font-figtree text-[15px] text-nanny-text`}
                                >
                                    {group}
                                </Text>
                            </TouchableOpacity>
                        );
                    })}
                </View>

                {!isEditing && (
                    <>
                <SectionTitle>Medidas actuales</SectionTitle>
                <View className="flex-row gap-5">
                    <View className="flex-1">
                        <Text className="mb-2 font-figtree text-[15px] text-nanny-muted">Peso (kg)</Text>
                        <TextInput
                            className={inputClass}
                    style={SHADOWS.field}
                            placeholder="ej. 22.5"
                            placeholderTextColor="#9E9EA3"
                            keyboardType="decimal-pad"
                            value={weight}
                            onChangeText={setWeight}
                        />
                    </View>
                    <View className="flex-1">
                        <Text className="mb-2 font-figtree text-[15px] text-nanny-muted">Altura (cm)</Text>
                        <TextInput
                            className={inputClass}
                    style={SHADOWS.field}
                            placeholder="ej. 118"
                            placeholderTextColor="#9E9EA3"
                            keyboardType="decimal-pad"
                            value={height}
                            onChangeText={setHeight}
                        />
                    </View>
                </View>
                    </>
                )}

                <SectionTitle>Alergias</SectionTitle>
                <TagListInput
                    placeholder="ej. Penicilina"
                    items={allergies}
                    onChange={setAllergies}
                />

                {/* Al editar, vacunas, condiciones y medicamentos se gestionan desde el perfil del hijo */}
                {!isEditing && (
                    <>
                        <SectionTitle>Vacunas</SectionTitle>
                        <TagListInput
                            placeholder="ej. Triple vírica"
                            items={vaccines}
                            onChange={setVaccines}
                        />

                        <SectionTitle>Condiciones crónicas</SectionTitle>
                        <TagListInput
                            placeholder="ej. Asma, Diabetes tipo 1"
                            items={conditions}
                            onChange={setConditions}
                        />

                        <SectionTitle>Medicamentos</SectionTitle>
                        <MedicineListInput items={medicines} onChange={setMedicines} />
                    </>
                )}
            </ScrollView>
        </View>
    );
}
