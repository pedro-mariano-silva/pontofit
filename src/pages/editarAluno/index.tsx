import React, { useEffect, useState } from "react";
import {
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  ScrollView,
  View,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "../../../App";
import { supabase } from "../../lib/supabase";
import { style } from "./styles";
import { Ionicons } from "@expo/vector-icons";

type EditarAlunoRouteProp = RouteProp<RootStackParamList, "EditarAluno">;
type NavigationProp = NativeStackNavigationProp<
  RootStackParamList,
  "EditarAluno"
>;

interface PacoteAula {
  id: string;
  titulo: string;
  frequenciaSemanal: number;
  aulasMes: number;
}

const PACOTES_AULA: PacoteAula[] = [
  {
    id: "2x",
    titulo: "2x por semana",
    frequenciaSemanal: 2,
    aulasMes: 9,
  },
  {
    id: "3x",
    titulo: "3x por semana",
    frequenciaSemanal: 3,
    aulasMes: 12,
  },
  {
    id: "4x",
    titulo: "4x por semana",
    frequenciaSemanal: 4,
    aulasMes: 16,
  },
];

const DIAS_VENCIMENTO_RAPIDOS = [5, 10, 15, 20, 25];

export default function EditarAluno() {
  const route = useRoute<EditarAlunoRouteProp>();
  const navigation = useNavigation<NavigationProp>();

  const { alunoId } = route.params;

  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [pacoteSelecionado, setPacoteSelecionado] =
    useState<PacoteAula | null>(null);
  const [diaVencimentoTexto, setDiaVencimentoTexto] = useState("");

  const [senhaTemporaria, setSenhaTemporaria] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");

  const [loading, setLoading] = useState(true);
  const [salvando, setSalvando] = useState(false);

  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [mostrarConfirmacao, setMostrarConfirmacao] = useState(false);

  // ==========================================
  // CARREGA ALUNO
  // ==========================================

  useEffect(() => {
    carregarAluno();
  }, [alunoId]);

  async function carregarAluno() {
    try {
      setLoading(true);

      const { data, error } = await supabase.functions.invoke(
        "editar-aluno",
        {
          body: {
            acao: "buscar",
            alunoId,
          },
        }
      );

      if (error) {
        let mensagem = "Não foi possível carregar os dados do aluno.";

        try {
          const contexto = await error.context?.json();
          if (contexto?.error) {
            mensagem = contexto.error;
          }
        } catch {}

        Alert.alert("Erro", mensagem);
        return;
      }

      if (data?.error) {
        Alert.alert("Erro", data.error);
        return;
      }

      setNome(data?.aluno?.nome ?? "");
      setEmail(data?.aluno?.email ?? "");

      // Preenche o pacote se o aluno já tiver cadastrado
      const freq = data?.aluno?.frequencia_semanal;
      if (freq) {
        const pacoteEncontrado = PACOTES_AULA.find(
          (p) => p.frequenciaSemanal === freq
        );
        setPacoteSelecionado(pacoteEncontrado ?? null);
      }

      // Preenche o dia de vencimento se já existir
      const diaVenc = data?.aluno?.dia_vencimento;
      if (diaVenc) {
        setDiaVencimentoTexto(String(diaVenc));
      }
    } catch (error) {
      console.log("Erro inesperado ao carregar aluno:", error);
      Alert.alert("Erro", "Não foi possível carregar os dados.");
    } finally {
      setLoading(false);
    }
  }

  function handleChangeDiaVencimento(texto: string) {
    const apenasNumeros = texto.replace(/[^0-9]/g, "");
    if (!apenasNumeros) {
      setDiaVencimentoTexto("");
      return;
    }

    const numero = parseInt(apenasNumeros, 10);
    if (numero > 31) {
      setDiaVencimentoTexto("31");
      return;
    }

    setDiaVencimentoTexto(String(numero));
  }

  // ==========================================
  // SALVAR ALTERAÇÕES
  // ==========================================

  async function salvarAlteracoes() {
    const nomeLimpo = nome.trim();
    const emailLimpo = email.trim().toLowerCase();
    const senhaLimpa = senhaTemporaria.trim();
    const confirmacaoLimpa = confirmarSenha.trim();
    const diaVencimentoNumero = diaVencimentoTexto
      ? parseInt(diaVencimentoTexto, 10)
      : null;

    if (!nomeLimpo) {
      Alert.alert("Atenção", "Digite o nome do aluno.");
      return;
    }

    if (!emailLimpo) {
      Alert.alert("Atenção", "Digite o e-mail do aluno.");
      return;
    }

    const emailValido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailLimpo);
    if (!emailValido) {
      Alert.alert("Atenção", "Digite um e-mail válido.");
      return;
    }

    if (!pacoteSelecionado) {
      Alert.alert("Atenção", "Selecione o pacote de aulas do aluno.");
      return;
    }

    if (
      !diaVencimentoNumero ||
      isNaN(diaVencimentoNumero) ||
      diaVencimentoNumero < 1 ||
      diaVencimentoNumero > 31
    ) {
      Alert.alert(
        "Atenção",
        "Selecione ou informe um dia de vencimento válido (1 a 31)."
      );
      return;
    }

    if (senhaLimpa && senhaLimpa.length < 6) {
      Alert.alert(
        "Atenção",
        "A senha temporária deve ter pelo menos 6 caracteres."
      );
      return;
    }

    if (senhaLimpa !== confirmacaoLimpa) {
      Alert.alert("Atenção", "As senhas temporárias não coincidem.");
      return;
    }

    try {
      setSalvando(true);

      const { data, error } = await supabase.functions.invoke(
        "editar-aluno",
        {
          body: {
            acao: "salvar",
            alunoId,
            nome: nomeLimpo,
            email: emailLimpo,
            novaSenha: senhaLimpa,
            frequencia_semanal: pacoteSelecionado.frequenciaSemanal,
            aulas_mes: pacoteSelecionado.aulasMes,
            plano_nome: pacoteSelecionado.titulo,
            dia_vencimento: diaVencimentoNumero,
          },
        }
      );

      if (error) {
        let mensagem = "Não foi possível salvar as alterações.";

        try {
          const contexto = await error.context?.json();
          if (contexto?.error) {
            mensagem = contexto.error;
          }
        } catch {}

        Alert.alert("Erro", mensagem);
        return;
      }

      if (data?.error) {
        Alert.alert("Erro", data.error);
        return;
      }

      if (senhaLimpa) {
        Alert.alert(
          "Senha temporária criada",
          "Os dados foram atualizados. O aluno deverá entrar usando essa senha temporária e será obrigado a criar uma nova senha pessoal no próximo acesso.",
          [
            {
              text: "OK",
              onPress: () => navigation.goBack(),
            },
          ]
        );
        return;
      }

      Alert.alert("Sucesso", "Dados do aluno atualizados com sucesso.", [
        {
          text: "OK",
          onPress: () => navigation.goBack(),
        },
      ]);
    } catch (error) {
      console.log("Erro inesperado ao salvar:", error);
      Alert.alert("Erro", "Não foi possível salvar as alterações.");
    } finally {
      setSalvando(false);
    }
  }

  // ==========================================
  // LOADING
  // ==========================================

  if (loading) {
    return (
      <View style={style.loadingContainer}>
        <ActivityIndicator size="large" />
        <Text style={style.loadingText}>Carregando aluno...</Text>
      </View>
    );
  }

  const diaSelecionadoNumero = parseInt(diaVencimentoTexto, 10);

  // ==========================================
  // TELA
  // ==========================================

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={Platform.OS === "ios" ? 20 : 0}
    >
      <ScrollView
        style={style.container}
        contentContainerStyle={[
          style.contentContainer,
          { paddingBottom: 140 },
        ]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        showsVerticalScrollIndicator={false}
      >
        <TouchableOpacity
          style={style.backButton}
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
        >
          <Text style={style.backButtonText}>‹ Voltar</Text>
        </TouchableOpacity>

        <Text style={style.title}>Editar aluno</Text>
        <Text style={style.subtitle}>
          Atualize os dados, o plano ou crie uma senha temporária.
        </Text>

        <View style={style.formCard}>
          {/* NOME */}
          <Text style={style.label}>Nome</Text>
          <TextInput
            style={style.input}
            value={nome}
            onChangeText={setNome}
            placeholder="Nome do aluno"
            placeholderTextColor="#999"
            autoCapitalize="words"
            editable={!salvando}
          />

          {/* EMAIL */}
          <Text style={style.labelSpacing}>E-mail</Text>
          <TextInput
            style={style.input}
            value={email}
            onChangeText={setEmail}
            placeholder="E-mail do aluno"
            placeholderTextColor="#999"
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            editable={!salvando}
          />

          {/* PACOTE DE AULAS */}
          <Text style={style.labelSpacing}>Pacote de aulas</Text>
          <View style={{ gap: 10 }}>
            {PACOTES_AULA.map((pacote) => {
              const selecionado = pacoteSelecionado?.id === pacote.id;

              return (
                <TouchableOpacity
                  key={pacote.id}
                  onPress={() => setPacoteSelecionado(pacote)}
                  disabled={salvando}
                  activeOpacity={0.75}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: 14,
                    borderRadius: 10,
                    borderWidth: 1.5,
                    borderColor: selecionado ? "#248A3D" : "#DADADA",
                    backgroundColor: selecionado ? "#F0FDF4" : "#FFFFFF",
                  }}
                >
                  <View>
                    <Text
                      style={{
                        fontSize: 15,
                        fontWeight: "600",
                        color: "#222",
                      }}
                    >
                      {pacote.titulo}
                    </Text>
                    <Text
                      style={{
                        fontSize: 13,
                        color: "#666",
                        marginTop: 2,
                      }}
                    >
                      {pacote.aulasMes} aulas por mês
                    </Text>
                  </View>

                  <Ionicons
                    name={
                      selecionado ? "radio-button-on" : "radio-button-off"
                    }
                    size={22}
                    color={selecionado ? "#248A3D" : "#999"}
                  />
                </TouchableOpacity>
              );
            })}
          </View>

          {/* DIA DO VENCIMENTO */}
          <Text style={style.labelSpacing}>Dia do vencimento</Text>
          <View
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              gap: 8,
              marginBottom: 10,
            }}
          >
            {DIAS_VENCIMENTO_RAPIDOS.map((dia) => {
              const selecionado = diaSelecionadoNumero === dia;

              return (
                <TouchableOpacity
                  key={dia}
                  onPress={() => setDiaVencimentoTexto(String(dia))}
                  disabled={salvando}
                  activeOpacity={0.75}
                  style={{
                    paddingHorizontal: 13,
                    paddingVertical: 9,
                    borderRadius: 10,
                    borderWidth: 1.5,
                    borderColor: selecionado ? "#248A3D" : "#DADADA",
                    backgroundColor: selecionado ? "#248A3D" : "#FFFFFF",
                  }}
                >
                  <Text
                    style={{
                      fontSize: 13,
                      fontWeight: "700",
                      color: selecionado ? "#FFFFFF" : "#333",
                    }}
                  >
                    Dia {String(dia).padStart(2, "0")}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <TextInput
            style={style.input}
            placeholder="Ou digite outro dia do mês (1 a 31)"
            placeholderTextColor="#999"
            keyboardType="number-pad"
            maxLength={2}
            value={diaVencimentoTexto}
            onChangeText={handleChangeDiaVencimento}
            editable={!salvando}
          />

          {/* SEPARADOR */}
          <View style={style.separator} />

          {/* SENHA TEMPORÁRIA */}
          <Text style={style.passwordTitle}>Redefinir senha</Text>
          <Text style={style.passwordDescription}>
            Use esta opção somente se o aluno esqueceu a senha. A nova senha
            será temporária e deverá ser alterada pelo próprio aluno no próximo
            acesso.
          </Text>

          <Text style={style.labelSpacing}>Senha temporária</Text>
          <View style={style.passwordInputContainer}>
            <TextInput
              style={style.passwordInput}
              value={senhaTemporaria}
              onChangeText={setSenhaTemporaria}
              placeholder="Deixe vazio para não redefinir"
              placeholderTextColor="#999"
              secureTextEntry={!mostrarSenha}
              autoCapitalize="none"
              autoCorrect={false}
              editable={!salvando}
            />

            <TouchableOpacity
              style={style.eyeButton}
              onPress={() => setMostrarSenha((valorAtual) => !valorAtual)}
              activeOpacity={0.7}
              disabled={salvando}
            >
              <Ionicons
                name={mostrarSenha ? "eye-off-outline" : "eye-outline"}
                size={22}
                color="#666"
              />
            </TouchableOpacity>
          </View>

          <Text style={style.helperText}>Mínimo de 6 caracteres.</Text>

          <Text style={style.labelSpacing}>Confirmar senha temporária</Text>
          <View style={style.passwordInputContainer}>
            <TextInput
              style={style.passwordInput}
              value={confirmarSenha}
              onChangeText={setConfirmarSenha}
              placeholder="Digite novamente"
              placeholderTextColor="#999"
              secureTextEntry={!mostrarConfirmacao}
              autoCapitalize="none"
              autoCorrect={false}
              editable={!salvando}
            />

            <TouchableOpacity
              style={style.eyeButton}
              onPress={() =>
                setMostrarConfirmacao((valorAtual) => !valorAtual)
              }
              activeOpacity={0.7}
              disabled={salvando}
            >
              <Ionicons
                name={
                  mostrarConfirmacao ? "eye-off-outline" : "eye-outline"
                }
                size={22}
                color="#666"
              />
            </TouchableOpacity>
          </View>

          {/* SALVAR */}
          <TouchableOpacity
            style={[
              style.saveButton,
              salvando && style.saveButtonDisabled,
            ]}
            activeOpacity={0.7}
            disabled={salvando}
            onPress={salvarAlteracoes}
          >
            {salvando ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={style.saveButtonText}>SALVAR ALTERAÇÕES</Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}