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
    isShared?: boolean;
};

type RegistroHijoParams = {
    RegistroHijo: { userId?: number; child?: EditableChild };
};

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

// Campos del mockup: pastillas blancas sin borde con una sombra muy suave (SHADOWS.field)
const inputClass =
    "bg-nanny-card rounded-full px-6 py-4 font-figtree text-[16px] text-nanny-text";

function SectionTitle({ children }: { children: string }) {
    return (
        <Text className="mt-7 mb-3 font-figtree-medium text-[15px] uppercase tracking-wide text-nanny-text">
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

const formatDate = (d: Date) =>
    d.toLocaleDateString("es-ES", { day: "2-digit", month: "2-digit", year: "numeric" });

// Abre el selector de fecha nativo: diálogo en Android, calendario en línea en iOS
function useDatePicker(value: Date | null, onChange: (date: Date) => void) {
    const [iosOpen, setIosOpen] = useState(false);
    const open = () => {
        if (Platform.OS === "android") {
            DateTimePickerAndroid.open({
                value: value ?? new Date(),
                mode: "date",
                maximumDate: new Date(),
                onChange: (_, selected) => selected && onChange(selected),
            });
        } else {
            setIosOpen((v) => !v);
        }
    };
    const iosPicker =
        Platform.OS === "ios" && iosOpen ? (
            <DateTimePicker
                value={value ?? new Date()}
                mode="date"
                display="inline"
                maximumDate={new Date()}
                onChange={(_, selected) => selected && onChange(selected)}
            />
        ) : null;
    return { open, iosPicker };
}

// Campo de fecha con el mismo aspecto que los TextInput (sin icono de calendario)
function DateField({ value, onPress, className = "" }: { value: Date | null; onPress: () => void; className?: string }) {
    return (
        <TouchableOpacity
            onPress={onPress}
            className={`${inputClass} ${className}`}
            style={SHADOWS.field}
            accessibilityRole="button"
        >
            <Text className={`font-figtree text-[16px] ${value ? "text-nanny-text" : "text-nanny-subtle"}`}>
                {value ? formatDate(value) : "dd/mm/aaaa"}
            </Text>
        </TouchableOpacity>
    );
}

// Botón ancho "+ Añadir ..." de vacunas y medicamentos
function WideAddButton({ label, onPress, disabled }: { label: string; onPress: () => void; disabled: boolean }) {
    return (
        <TouchableOpacity
            onPress={onPress}
            disabled={disabled}
            className="mt-3 flex-row items-center justify-center rounded-full bg-nanny-card py-4"
            style={[SHADOWS.field, disabled && { opacity: 0.5 }]}
            accessibilityRole="button"
            accessibilityState={{ disabled }}
        >
            <Ionicons name="add" size={20} color="#1C1C1E" />
            <Text className="ml-1.5 font-figtree-medium text-[16px] text-nanny-text">{label}</Text>
        </TouchableOpacity>
    );
}

function DraftList<T>({ items, label, onChange }: { items: T[]; label: (item: T) => string; onChange: (items: T[]) => void }) {
    if (items.length === 0) return null;
    return (
        <View className="flex-row flex-wrap gap-2 mt-3">
            {items.map((item, i) => (
                <TouchableOpacity
                    key={`${label(item)}-${i}`}
                    onPress={() => onChange(items.filter((_, idx) => idx !== i))}
                    className="bg-white/80 rounded-full px-3 py-1"
                >
                    <Text className="text-nanny-text text-body">{label(item)} ✕</Text>
                </TouchableOpacity>
            ))}
        </View>
    );
}

type VaccineDraft = { name: string; appliedAt: Date | null };

// Nombre y fecha de aplicación en la misma fila; debajo "+ Añadir vacuna"
function VaccineListInput({ items, onChange }: { items: VaccineDraft[]; onChange: (items: VaccineDraft[]) => void }) {
    const [name, setName] = useState("");
    const [appliedAt, setAppliedAt] = useState<Date | null>(null);
    const picker = useDatePicker(appliedAt, setAppliedAt);

    const add = () => {
        if (!name.trim()) return;
        onChange([...items, { name: name.trim(), appliedAt }]);
        setName("");
        setAppliedAt(null);
    };

    return (
        <View>
            <View className="flex-row gap-3">
                <TextInput
                    className={`flex-1 ${inputClass}`}
                    style={SHADOWS.field}
                    placeholder="ej. Triple vírica"
                    placeholderTextColor="#9E9EA3"
                    value={name}
                    onChangeText={setName}
                />
                <DateField value={appliedAt} onPress={picker.open} className="w-40" />
            </View>
            {picker.iosPicker}
            <WideAddButton label="Añadir vacuna" onPress={add} disabled={!name.trim()} />
            <DraftList
                items={items}
                onChange={onChange}
                label={(v) => (v.appliedAt ? `${v.name} · ${formatDate(v.appliedAt)}` : v.name)}
            />
        </View>
    );
}

type MedicineDraft = { name: string; dosage: string; intervalHours?: number };

// Nombre a todo el ancho; Dosis y Frecuencia (horas) en una fila; debajo "+ Añadir medicamento".
// La dosis es obligatoria en el backend.
function MedicineListInput({ items, onChange }: { items: MedicineDraft[]; onChange: (items: MedicineDraft[]) => void }) {
    const [name, setName] = useState("");
    const [dosage, setDosage] = useState("");
    const [frequency, setFrequency] = useState("");
    const canAdd = !!name.trim() && !!dosage.trim();

    const add = () => {
        if (!canAdd) return;
        const hours = parseInt(frequency, 10);
        onChange([
            ...items,
            { name: name.trim(), dosage: dosage.trim(), intervalHours: hours > 0 ? hours : undefined },
        ]);
        setName("");
        setDosage("");
        setFrequency("");
    };

    return (
        <View>
            <TextInput
                className={inputClass}
                style={SHADOWS.field}
                placeholder="Nombre del medicamento"
                placeholderTextColor="#9E9EA3"
                value={name}
                onChangeText={setName}
            />
            <View className="mt-3 flex-row gap-3">
                <TextInput
                    className={`flex-1 ${inputClass}`}
                    style={SHADOWS.field}
                    placeholder="Dosis (ej. 2.5 ml)"
                    placeholderTextColor="#9E9EA3"
                    value={dosage}
                    onChangeText={setDosage}
                />
                <TextInput
                    className={`flex-1 ${inputClass}`}
                    style={SHADOWS.field}
                    placeholder="Cada (horas)"
                    placeholderTextColor="#9E9EA3"
                    keyboardType="number-pad"
                    value={frequency}
                    onChangeText={(t) => setFrequency(t.replace(/[^0-9]/g, ""))}
                />
            </View>
            <WideAddButton label="Añadir medicamento" onPress={add} disabled={!canAdd} />
            <DraftList
                items={items}
                onChange={onChange}
                label={(m) => [m.name, m.dosage, m.intervalHours ? `cada ${m.intervalHours} h` : null].filter(Boolean).join(" · ")}
            />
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

    const [name, setName] = useState(editingChild?.name ?? "");
    const [surname, setSurname] = useState(editingChild?.surname ?? "");
    const [birthDate, setBirthDate] = useState<Date | null>(
        editingChild ? new Date(editingChild.birthDate) : null,
    );
    const [bloodGroup, setBloodGroup] = useState<string | null>(editingChild?.bloodGroup ?? null);
    const [weight, setWeight] = useState("");
    const [height, setHeight] = useState("");
    // Al editar, las alergias se gestionan desde la ficha del menor: aquí solo al crearlo
    const [allergies, setAllergies] = useState<string[]>([]);
    const [conditions, setConditions] = useState<string[]>([]);
    const [seriousDiseases, setSeriousDiseases] = useState<string[]>([]);
    const [vaccines, setVaccines] = useState<VaccineDraft[]>([]);
    const [medicines, setMedicines] = useState<MedicineDraft[]>([]);
    const [saving, setSaving] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [avatarUrl, setAvatarUrl] = useState<string | null>(editingChild?.avatarUrl ?? null);
    const [avatarPickerOpen, setAvatarPickerOpen] = useState(false);
    const [initialEditValues] = useState(() => JSON.stringify({
        name: editingChild?.name ?? '',
        surname: editingChild?.surname ?? '',
        birthDate: editingChild?.birthDate ? new Date(editingChild.birthDate).toISOString().slice(0, 10) : null,
        bloodGroup: editingChild?.bloodGroup ?? null,
        avatarUrl: editingChild?.avatarUrl ?? null,
    }));

    const birthDatePicker = useDatePicker(birthDate, setBirthDate);

    // Obligatorios: nombre y fecha de nacimiento
    const isValid = name.trim().length > 0 && birthDate !== null;
    const hasChanges = !isEditing || JSON.stringify({
        name,
        surname,
        birthDate: birthDate ? birthDate.toISOString().slice(0, 10) : null,
        bloodGroup,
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
                bloodGroup: bloodGroup ?? undefined,
                // Solo se envía si se ha elegido un avatar (sin elegir se conserva el que hubiera)
                avatarUrl: getPenguinAvatar(avatarUrl) ? avatarUrl : undefined,
            };

            const response = isEditing
                ? await fetch(`${API_URL}/child/${editingChild!.id}`, {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    // Las alergias no se tocan aquí: se mantienen las de la ficha
                    body: JSON.stringify(basicData),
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
                        seriousDiseases: seriousDiseases.length ? seriousDiseases : undefined,
                        vaccines: vaccines.length
                            ? vaccines.map((v) => ({ name: v.name, appliedAt: v.appliedAt?.toISOString() }))
                            : undefined,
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

    // Solo el propietario puede borrar: los menores compartidos por QR llegan con id negativo / isShared
    const canDelete = isEditing && editingChild!.id > 0 && !editingChild!.isShared;

    const handleDelete = () => {
        if (!canDelete || deleting) return;
        Alert.alert(
            "Eliminar menor",
            `Se eliminará a ${editingChild!.name} y todos sus datos (vacunas, medicamentos, condiciones y mediciones). Esta acción no se puede deshacer.`,
            [
                { text: "Cancelar", style: "cancel" },
                {
                    text: "Eliminar",
                    style: "destructive",
                    onPress: async () => {
                        setDeleting(true);
                        try {
                            const response = await fetch(`${API_URL}/child/${editingChild!.id}`, { method: "DELETE" });
                            if (!response.ok) throw new Error(`HTTP ${response.status}`);
                            // Vuelve al Libro de familia (la ficha del menor ya no existe)
                            navigation.navigate("MainTabs", { screen: "Familia", params: { screen: "ChildPicker" } });
                        } catch (error) {
                            console.error("Error eliminando hijo:", error);
                            Alert.alert("Error", "No se pudo eliminar al menor.");
                        } finally {
                            setDeleting(false);
                        }
                    },
                },
            ],
        );
    };

    const avatarImage = getPenguinAvatar(avatarUrl) ? (
        <PenguinAvatarArt avatar={getPenguinAvatar(avatarUrl)!} size={isEditing ? 72 : 104} />
    ) : (
        <View
            className="items-center justify-center rounded-full bg-nanny-placeholder"
            style={{ width: isEditing ? 72 : 104, height: isEditing ? 72 : 104 }}
        >
            <Ionicons name="happy-outline" size={isEditing ? 32 : 44} color="#ffffff" />
        </View>
    );

    return (
        <View className="flex-1" style={{ paddingTop: insets.top, backgroundColor: COLORS.background }}>
            <ScreenBackground />
            {/* Cabecera */}
            <View className="flex-row items-center justify-between px-6 pb-2 pt-5">
                <TouchableOpacity onPress={() => navigation.goBack()} accessibilityRole="button">
                    <Text className="font-figtree text-[16px] text-nanny-text">Cancelar</Text>
                </TouchableOpacity>
                <Text className="font-figtree-medium text-[22px] text-nanny-text">{isEditing ? "Editar menor" : "Añadir niño/a"}</Text>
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
                {isEditing ? (
                    // Tarjeta con la foto del menor (se toca para cambiarla)
                    <View className="mt-6 flex-row items-center rounded-[28px] bg-nanny-card p-4" style={SHADOWS.card}>
                        <TouchableOpacity
                            onPress={() => setAvatarPickerOpen(true)}
                            activeOpacity={0.8}
                            accessibilityRole="button"
                            accessibilityLabel="Cambiar imagen"
                        >
                            {avatarImage}
                            <View
                                className="absolute bottom-0 right-0 h-7 w-7 items-center justify-center rounded-full bg-white"
                                style={SHADOWS.field}
                            >
                                <Ionicons name="pencil" size={13} color="#1C1C1E" />
                            </View>
                        </TouchableOpacity>
                        <View className="ml-4 flex-1">
                            <Text className="font-figtree-medium text-[17px] text-nanny-text">Información personal</Text>
                            <Text className="mt-1 font-figtree text-[14px] text-nanny-muted">
                                Actualiza los datos básicos del menor.
                            </Text>
                        </View>
                    </View>
                ) : (
                    // Avatar: se toca para elegir uno de los pingüinos
                    <View className="mt-6 items-center">
                        <TouchableOpacity
                            onPress={() => setAvatarPickerOpen(true)}
                            activeOpacity={0.8}
                            accessibilityRole="button"
                            accessibilityLabel="Cambiar imagen"
                        >
                            {avatarImage}
                            <View
                                className="absolute bottom-0 right-0 h-8 w-8 items-center justify-center rounded-full bg-white"
                                style={SHADOWS.field}
                            >
                                <Ionicons name="pencil" size={15} color="#1C1C1E" />
                            </View>
                        </TouchableOpacity>
                        <Text className="mt-2 font-figtree text-[14px] text-nanny-muted">Cambiar imagen</Text>
                    </View>
                )}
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
                <DateField value={birthDate} onPress={birthDatePicker.open} />
                {birthDatePicker.iosPicker}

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

                {/* Al editar, alergias, condiciones, vacunas y medicamentos se gestionan desde la ficha del menor */}
                {!isEditing && (
                    <>
                        <SectionTitle>Alergias</SectionTitle>
                        <TagListInput placeholder="ej. Penicilina" items={allergies} onChange={setAllergies} />

                        <SectionTitle>Condiciones crónicas</SectionTitle>
                        <TagListInput
                            placeholder="ej. Asma, Diabetes tipo 1"
                            items={conditions}
                            onChange={setConditions}
                        />

                        <SectionTitle>Enfermedades graves / antecedentes</SectionTitle>
                        <TagListInput
                            placeholder="ej. Cardiopatía congénita"
                            items={seriousDiseases}
                            onChange={setSeriousDiseases}
                        />

                        <SectionTitle>Vacunas</SectionTitle>
                        <VaccineListInput items={vaccines} onChange={setVaccines} />

                        <SectionTitle>Medicamentos</SectionTitle>
                        <MedicineListInput items={medicines} onChange={setMedicines} />
                    </>
                )}

                {canDelete && (
                    <>
                        <SectionTitle>Zona sensible</SectionTitle>
                        <Text className="font-figtree text-[14px] text-nanny-muted">
                            Al eliminar al menor se borran su ficha y todos sus datos de salud. Esta acción no se puede deshacer.
                        </Text>
                        <TouchableOpacity
                            onPress={handleDelete}
                            disabled={deleting}
                            className="mt-4 flex-row items-center justify-center rounded-full py-4"
                            style={[SHADOWS.field, { backgroundColor: COLORS.surface, opacity: deleting ? 0.5 : 1 }]}
                            accessibilityRole="button"
                        >
                            <Ionicons name="trash-outline" size={18} color={COLORS.danger} />
                            <Text className="ml-2 font-figtree-medium text-[16px]" style={{ color: COLORS.danger }}>
                                Eliminar menor
                            </Text>
                        </TouchableOpacity>
                    </>
                )}
            </ScrollView>
        </View>
    );
}
