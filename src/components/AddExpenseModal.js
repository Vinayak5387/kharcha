import React, { useEffect, useRef, useState } from 'react';
import {
    Modal, View, Text, TextInput, TouchableOpacity, StyleSheet,
    Platform, KeyboardAvoidingView,
} from 'react-native';
import { X } from 'lucide-react-native';
import { colors as c } from '../theme/colors';

export default function AddExpenseModal({ visible, onClose, onSave }) {
    const [amount, setAmount] = useState('');
    const [note, setNote] = useState('');
    const amountRef = useRef(null);

    useEffect(() => {
        if (visible) {
            setAmount('');
            setNote('');
            const t = setTimeout(() => amountRef.current?.focus(), 350);
            return () => clearTimeout(t);
        }
    }, [visible]);

    const valid = parseFloat(amount) > 0;

    const save = () => {
        if (!valid) return;
        onSave(parseFloat(amount), note.trim());
    };

    return (
        <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
            <KeyboardAvoidingView
                style={{ flex: 1 }}
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                <View style={s.backdrop}>
                    <TouchableOpacity style={StyleSheet.absoluteFill} activeOpacity={1} onPress={onClose} />
                    <View style={s.sheet}>
                        <View style={s.head}>
                            <Text style={s.title}>Record Expense</Text>
                            <TouchableOpacity style={s.closeBtn} onPress={onClose}>
                                <X size={20} color={c.secondary} />
                            </TouchableOpacity>
                        </View>

                        <Text style={s.label}>Amount</Text>
                        <View style={s.amountRow}>
                            <Text style={s.rupee}>{'\u20B9'}</Text>
                            <TextInput
                                ref={amountRef}
                                style={s.amountInput}
                                value={amount}
                                onChangeText={setAmount}
                                placeholder="0"
                                placeholderTextColor={c.secondary}
                                keyboardType="number-pad"
                            />
                        </View>

                        <Text style={[s.label, { marginTop: 12 }]}>Description / Merchant</Text>
                        <TextInput
                            style={s.noteInput}
                            value={note}
                            onChangeText={setNote}
                            placeholder="e.g. Metro ticket, Snacks"
                            placeholderTextColor={c.secondary}
                        />

                        <TouchableOpacity
                            style={[s.saveBtn, !valid && s.saveDisabled]}
                            onPress={save}
                            disabled={!valid}
                            activeOpacity={0.9}>
                            <Text style={s.saveText}>Save Expense</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
}

const s = StyleSheet.create({
    backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end', paddingHorizontal: 16, paddingBottom: 16 },
    sheet: { width: '100%', backgroundColor: c.surfaceContainerLow, borderWidth: 1, borderColor: c.borderSubtle, borderRadius: 12, padding: 20 },
    head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
    title: { fontSize: 16, fontWeight: '600', color: c.onSurface },
    closeBtn: { width: 32, height: 32, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
    label: { fontSize: 11, color: c.secondary, marginBottom: 4 },
    amountRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: c.surfaceContainer, borderWidth: 1, borderColor: c.borderSubtle, borderRadius: 8, paddingHorizontal: 12 },
    rupee: { fontSize: 16, fontWeight: '600', color: c.secondary, marginRight: 8 },
    amountInput: { flex: 1, fontSize: 20, fontWeight: '600', color: c.onSurface, paddingVertical: 10 },
    noteInput: { backgroundColor: c.surfaceContainer, borderWidth: 1, borderColor: c.borderSubtle, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 12, fontSize: 14, color: c.onSurface },
    saveBtn: { backgroundColor: c.primaryContainer, borderRadius: 12, paddingVertical: 13, alignItems: 'center', marginTop: 20 },
    saveDisabled: { opacity: 0.5 },
    saveText: { color: '#ffffff', fontSize: 13, fontWeight: '500' },
});