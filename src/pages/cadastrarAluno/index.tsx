import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "../../../App";
import { supabase } from "../../lib/supabase";
import { style } from "./styles";

type NavProps = NativeStackNavigationProp<
  RootStackParamList,
  "CadastrarAluno"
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

export default function CadastrarAluno() {
  const navigation = useNavigation<NavProps>();

  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [telefone, setTelefone] = useState("");
  const [senha, setSenha] = useState("");
  const [pacoteSelecionado, setPacoteSelecionado] =
    useState<PacoteAula | null>(null);
  const [diaVencimentoTexto, setDiaVencimentoTexto] = useState("");

  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [loading, setLoading] = useState(false);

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

  async function cadastrarAluno() {
    const nomeLimpo = nome.trim();
    const emailLimpo = email.trim().toLowerCase();
    const telefoneLimpo = telefone.trim();
    const diaVencimentoNumero = parseInt(diaVencimentoTexto, 10);

    if (!nomeLimpo || !emailLimpo || !senha) {
      Alert.alert("Atenção", "Preencha nome, e-mail e senha.");
      return;
    }

    if (senha.length < 6) {
      Alert.alert(
        "Atenção",
        "A senha deve possuir pelo menos 6 caracteres."
      );
      return;
    }

    if (!pacoteSelecionado) {
      Alert.alert("Atenção", "Selecione um pacote de aulas para o aluno.");
      return;
    }

    if (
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

    try {
      setLoading(true);

      const { data, error } = await supabase.functions.invoke(
        "criar-aluno",
        {
          body: {
            nome: nomeLimpo,
            email: emailLimpo,
            telefone: telefoneLimpo,
            senha,
            frequencia_semanal: pacoteSelecionado.frequenciaSemanal,
            aulas_mes: pacoteSelecionado.aulasMes,
            plano_nome: pacoteSelecionado.titulo,
            dia_vencimento: diaVencimentoNumero,
          },
        }
      );

      if (error) {
        let mensagemErro =
          error.message || "Não foi possível cadastrar o aluno.";

        try {
          const context = (error as any).context;
          if (context) {
            const resposta = await context.json();
            if (resposta?.error) {
              mensagemErro = resposta.error;
            }
          }
        } catch (erroContexto) {
          console.log("Não foi possível ler o corpo do erro:", erroContexto);
        }

        Alert.alert("Erro ao cadastrar aluno", mensagemErro);
        return;
      }

      if (!data?.success) {
        Alert.alert(
          "Erro ao cadastrar aluno",
          data?.error ?? "Não foi possível cadastrar o aluno."
        );
        return;
      }

      Alert.alert(
        "Aluno cadastrado",
        `${nomeLimpo} foi cadastrado no plano ${pacoteSelecionado.titulo} com vencimento todo dia ${diaVencimentoNumero}.`,
        [
          {
            text: "OK",
            onPress: () => navigation.goBack(),
          },
        ]
      );

      setNome("");
      setEmail("");
      setTelefone("");
      setSenha("");
      setPacoteSelecionado(null);
      setDiaVencimentoTexto("");
    } catch (error) {
      console.log("ERRO INESPERADO NO CADASTRO:", error);
      Alert.alert(
        "Erro",
        "Ocorreu um erro inesperado ao cadastrar o aluno."
      );
    } finally {
      setLoading(false);
    }
  }

  const diaSelecionadoNumero = parseInt(diaVencimentoTexto, 10);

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
        {/* VOLTAR */}
        <TouchableOpacity
          style={style.backButton}
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
        >
          <Text style={style.backButtonText}>‹ Voltar</Text>
        </TouchableOpacity>

        {/* TÍTULO */}
        <Text style={style.title}>Cadastrar aluno</Text>
        <Text style={style.subtitle}>Crie o acesso de um novo aluno.</Text>

        {/* NOME */}
        <Text style={style.label}>NOME</Text>
        <TextInput
          style={style.input}
          placeholder="Nome completo"
          value={nome}
          onChangeText={setNome}
          autoCapitalize="words"
          editable={!loading}
        />

        {/* E-MAIL */}
        <Text style={style.label}>E-MAIL</Text>
        <TextInput
          style={style.input}
          placeholder="E-mail do aluno"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          value={email}
          onChangeText={setEmail}
          editable={!loading}
        />

        {/* TELEFONE */}
        <Text style={style.label}>TELEFONE</Text>
        <TextInput
          style={style.input}
          placeholder="Telefone"
          keyboardType="phone-pad"
          value={telefone}
          onChangeText={setTelefone}
          editable={!loading}
        />

        {/* SENHA */}
        <Text style={style.label}>SENHA INICIAL</Text>
        <View
          style={[
            style.input,
            {
              flexDirection: "row",
              alignItems: "center",
              paddingRight: 4,
            },
          ]}
        >
          <TextInput
            style={{ flex: 1, fontSize: 16 }}
            placeholder="Senha inicial"
            placeholderTextColor="#999"
            secureTextEntry={!mostrarSenha}
            value={senha}
            onChangeText={setSenha}
            autoCapitalize="none"
            autoCorrect={false}
            editable={!loading}
            returnKeyType="done"
          />

          <TouchableOpacity
            onPress={() => setMostrarSenha((valorAtual) => !valorAtual)}
            style={{ paddingHorizontal: 10, paddingVertical: 8 }}
            disabled={loading}
          >
            <Ionicons
              name={mostrarSenha ? "eye-outline" : "eye-off-outline"}
              size={22}
              color="#555"
            />
          </TouchableOpacity>
        </View>

        {/* PACOTE DE AULAS */}
        <Text style={style.label}>PACOTE DE AULAS</Text>
        <View style={{ gap: 10, marginBottom: 18 }}>
          {PACOTES_AULA.map((pacote) => {
            const selecionado = pacoteSelecionado?.id === pacote.id;

            return (
              <TouchableOpacity
                key={pacote.id}
                onPress={() => setPacoteSelecionado(pacote)}
                disabled={loading}
                activeOpacity={0.75}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: 14,
                  borderRadius: 10,
                  borderWidth: 1.5,
                  borderColor: selecionado ? "#111" : "#DDD",
                  backgroundColor: selecionado ? "#F4F4F5" : "#FFF",
                }}
              >
                <View>
                  <Text
                    style={{
                      fontSize: 16,
                      fontWeight: "600",
                      color: "#111",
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
                    selecionado
                      ? "radio-button-on"
                      : "radio-button-off"
                  }
                  size={22}
                  color={selecionado ? "#111" : "#999"}
                />
              </TouchableOpacity>
            );
          })}
        </View>

        {/* DIA DO VENCIMENTO */}
        <Text style={style.label}>DIA DO VENCIMENTO</Text>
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
                disabled={loading}
                activeOpacity={0.75}
                style={{
                  paddingHorizontal: 14,
                  paddingVertical: 10,
                  borderRadius: 10,
                  borderWidth: 1.5,
                  borderColor: selecionado ? "#111" : "#DDD",
                  backgroundColor: selecionado ? "#111" : "#FFF",
                }}
              >
                <Text
                  style={{
                    fontSize: 14,
                    fontWeight: "700",
                    color: selecionado ? "#FFF" : "#333",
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
          keyboardType="number-pad"
          maxLength={2}
          value={diaVencimentoTexto}
          onChangeText={handleChangeDiaVencimento}
          editable={!loading}
        />

        {/* BOTÃO */}
        <TouchableOpacity
          style={style.button}
          onPress={cadastrarAluno}
          disabled={loading}
          activeOpacity={0.7}
        >
          {loading ? (
            <ActivityIndicator />
          ) : (
            <Text style={style.buttonText}>CADASTRAR ALUNO</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}