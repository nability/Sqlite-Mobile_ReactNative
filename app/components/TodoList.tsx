import React, { useEffect, useState } from "react";
import {
  Alert,
  Dimensions,
  FlatList,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import {
  Todo,
  addTodo,
  deleteTodo,
  getTodos,
  initDB,
  updateTodo,
} from "../services/todoService";

export default function TodoList() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [text, setText] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [dimensions, setDimensions] = useState(Dimensions.get('window'));

  // Update dimensions saat layar berubah
  useEffect(() => {
    const subscription = Dimensions.addEventListener('change', ({ window }) => {
      setDimensions(window);
    });

    return () => subscription?.remove();
  }, []);

  const isMobile = dimensions.width < 600;

  useEffect(() => {
    (async () => {
      try {
        await initDB();
        await reload();
      } catch (e) {
        console.error(e);
      }
    })();
  }, []);

  async function reload() {
    const data = await getTodos();
    setTodos(data);
  }

  async function handleAddOrUpdate() {
    if (!text.trim()) return;
    try {
      if (editingId) {
        await updateTodo(editingId, { text: text.trim() });
        setEditingId(null);
      } else {
        await addTodo(text.trim());
      }
      setText("");
      await reload();
    } catch (e) {
      console.error(e);
    }
  }

  async function handleToggle(item: Todo) {
    try {
      await updateTodo(item.id!, { done: item.done ? 0 : 1 });
      await reload();
    } catch (e) {
      console.error(e);
    }
  }

  function startEdit(item: Todo) {
    setEditingId(item.id ?? null);
    setText(item.text);
  }

  async function handleDelete(item: Todo) {
    try {
      await deleteTodo(item.id!);
      await reload();
    } catch (e) {
      console.error(e);
      if (Platform.OS === 'web') {
        window.alert("Gagal menghapus todo");
      } else {
        Alert.alert("Error", "Gagal menghapus todo");
      }
    }
  }

  function confirmDelete(item: Todo) {
    if (Platform.OS === 'web') {
      // Gunakan window.confirm untuk web
      if (window.confirm(`Yakin ingin menghapus "${item.text}"?`)) {
        handleDelete(item);
      }
    } else {
      // Gunakan Alert untuk mobile
      Alert.alert("Hapus Todo", `Yakin ingin menghapus "${item.text}"?`, [
        { text: "Batal", style: "cancel" },
        {
          text: "Hapus",
          style: "destructive",
          onPress: () => handleDelete(item),
        },
      ]);
    }
  }

  function renderItem({ item }: { item: Todo }) {
    return (
      <View style={[styles.itemContainer, isMobile && styles.itemContainerMobile]}>
        <TouchableOpacity 
          onPress={() => handleToggle(item)} 
          style={styles.itemContent}
          activeOpacity={0.7}
        >
          <View style={[styles.checkbox, item.done && styles.checkboxChecked]}>
            {item.done ? <Text style={styles.checkmark}>✓</Text> : null}
          </View>
          <Text style={[styles.itemText, isMobile && styles.itemTextMobile, item.done && styles.doneText]}>
            {item.text}
          </Text>
        </TouchableOpacity>
        <View style={[styles.actionButtons, isMobile && styles.actionButtonsMobile]}>
          <TouchableOpacity
            style={[styles.button, styles.editButton, isMobile && styles.buttonMobile]}
            onPress={() => startEdit(item)}
            activeOpacity={0.8}
          >
            <Text style={[styles.buttonText, isMobile && styles.buttonTextMobile]}>EDIT</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.button, styles.deleteButton, isMobile && styles.buttonMobile]}
            onPress={() => confirmDelete(item)}
            activeOpacity={0.8}
          >
            <Text style={[styles.buttonText, isMobile && styles.buttonTextMobile]}>DEL</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, isMobile && styles.containerMobile]}>
      <View style={[styles.header, isMobile && styles.headerMobile]}>
        <Text style={[styles.title, isMobile && styles.titleMobile]}>Todo (SQLite)</Text>
        <Text style={[styles.subtitle, isMobile && styles.subtitleMobile]}>Kelola tugas Anda dengan mudah</Text>
      </View>
      
      <View style={[styles.inputContainer, isMobile && styles.inputContainerMobile]}>
        <TextInput
          placeholder="Tulis todo..."
          placeholderTextColor="#999"
          value={text}
          onChangeText={setText}
          style={[styles.input, isMobile && styles.inputMobile]}
          onSubmitEditing={handleAddOrUpdate}
        />
        <TouchableOpacity
          style={[styles.addButton, editingId && styles.addButtonEdit, isMobile && styles.addButtonMobile]}
          onPress={handleAddOrUpdate}
          activeOpacity={0.8}
        >
          <Text style={[styles.addButtonText, isMobile && styles.addButtonTextMobile]}>
            {editingId ? "SIMPAN" : "TAMBAH"}
          </Text>
        </TouchableOpacity>
      </View>

      {editingId && (
        <View style={styles.editBanner}>
          <Text style={styles.editBannerText}>Mode Edit - Tekan Batal untuk membatalkan</Text>
          <TouchableOpacity onPress={() => { setEditingId(null); setText(""); }}>
            <Text style={styles.cancelText}>Batal</Text>
          </TouchableOpacity>
        </View>
      )}

      <FlatList
        data={todos}
        keyExtractor={(i) => String(i.id)}
        renderItem={renderItem}
        contentContainerStyle={todos.length === 0 && styles.emptyContainer}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>📝</Text>
            <Text style={styles.emptyMessage}>Belum ada todo</Text>
            <Text style={styles.emptySubtext}>Tambahkan todo pertama Anda di atas</Text>
          </View>
        }
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
    padding: 20,
  },
  containerMobile: {
    padding: 10,
    paddingHorizontal: 12,
  },
  header: {
    marginBottom: 24,
    paddingTop: 8,
  },
  headerMobile: {
    marginBottom: 16,
    paddingTop: 4,
  },
  title: {
    fontSize: 32,
    fontWeight: "bold",
    color: "#2c3e50",
    marginBottom: 4,
  },
  titleMobile: {
    fontSize: 24,
    marginBottom: 2,
  },
  subtitle: {
    fontSize: 14,
    color: "#7f8c8d",
  },
  subtitleMobile: {
    fontSize: 12,
  },
  inputContainer: {
    flexDirection: "row",
    marginBottom: 16,
    gap: 12,
  },
  inputContainerMobile: {
    flexDirection: "column",
    gap: 10,
    marginBottom: 12,
  },
  input: {
    flex: 1,
    backgroundColor: "#fff",
    borderWidth: 2,
    borderColor: "#e0e0e0",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    fontSize: 16,
    color: "#2c3e50",
    minHeight: 48,
    ...Platform.select({
      web: {
        outlineStyle: "none",
      },
    }),
  },
  inputMobile: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    borderRadius: 10,
    minHeight: 44,
    width: "100%",
  },
  addButton: {
    backgroundColor: "#3498db",
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#3498db",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  addButtonMobile: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 10,
    width: "100%",
  },
  addButtonEdit: {
    backgroundColor: "#27ae60",
    shadowColor: "#27ae60",
  },
  addButtonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "bold",
    letterSpacing: 0.5,
  },
  addButtonTextMobile: {
    fontSize: 13,
  },
  editBanner: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#fff3cd",
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
    borderLeftWidth: 4,
    borderLeftColor: "#ffc107",
    ...Platform.select({
      web: {
        boxShadow: "0 2px 4px rgba(0,0,0,0.1)",
      },
    }),
  },
  editBannerText: {
    color: "#856404",
    fontSize: 13,
    flex: 1,
    ...Platform.select({
      web: {
        fontSize: 12,
      },
    }),
  },
  cancelText: {
    color: "#856404",
    fontSize: 13,
    fontWeight: "bold",
    marginLeft: 8,
  },
  itemContainer: {
    backgroundColor: "#fff",
    borderRadius: 12,
    marginBottom: 12,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    borderLeftWidth: 4,
    borderLeftColor: "#3498db",
  },
  itemContainerMobile: {
    padding: 12,
    marginBottom: 10,
    borderRadius: 10,
    borderLeftWidth: 3,
  },
  itemContent: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    marginBottom: 12,
    ...Platform.select({
      web: {
        minHeight: 40,
      },
    }),
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: "#bdc3c7",
    marginRight: 12,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#fff",
  },
  checkboxChecked: {
    backgroundColor: "#27ae60",
    borderColor: "#27ae60",
  },
  checkmark: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "bold",
  },
  itemText: {
    fontSize: 16,
    color: "#2c3e50",
    flex: 1,
  },
  itemTextMobile: {
    fontSize: 14,
  },
  doneText: {
    textDecorationLine: "line-through",
    color: "#95a5a6",
  },
  actionButtons: {
    flexDirection: "row",
    gap: 8,
  },
  actionButtonsMobile: {
    gap: 8,
    flexWrap: "wrap",
  },
  button: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
    minWidth: 70,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonMobile: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    minWidth: 65,
    borderRadius: 7,
    flex: 1,
    maxWidth: "48%",
  },
  editButton: {
    backgroundColor: "#3498db",
    shadowColor: "#3498db",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  deleteButton: {
    backgroundColor: "#e74c3c",
    shadowColor: "#e74c3c",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  buttonText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "bold",
    letterSpacing: 0.5,
  },
  buttonTextMobile: {
    fontSize: 11,
    letterSpacing: 0.3,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyMessage: {
    fontSize: 18,
    color: "#7f8c8d",
    fontWeight: "600",
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: "#bdc3c7",
  },
});
