import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  ActivityIndicator,
  Platform,
  TouchableOpacity,
  TextInput,
} from 'react-native';
import * as Linking from 'expo-linking';
import { Ionicons } from '@expo/vector-icons';
import { WebView } from 'react-native-webview';

// =====================================
// ELEMENTOS DA GEOPOLÍTICA
// =====================================

const valores = [
  {
    icon: 'globe-outline',
    titulo: 'Ordem mundial',
    descricao:
      'Compreender como os países se organizam e disputam influência no cenário internacional.',
  },
  {
    icon: 'handshake-outline',
    titulo: 'Relações internacionais',
    descricao:
      'Conhecer alianças, acordos diplomáticos e relações entre diferentes nações.',
  },
  {
    icon: 'shield-outline',
    titulo: 'Segurança global',
    descricao:
      'Entender conflitos, disputas territoriais e os desafios para a paz mundial.',
  },
  {
    icon: 'trending-up-outline',
    titulo: 'Economia e poder',
    descricao:
      'Analisar como o comércio, os recursos naturais e a tecnologia influenciam os países.',
  },
];

// =====================================
// MAPA MUNDIAL
// =====================================

const mapaHTML = `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">

<meta name="viewport"
content="width=device-width, initial-scale=1.0">

<link rel="stylesheet"
href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>

<style>
html, body {
  margin: 0;
  padding: 0;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

#map {
  width: 100%;
  height: 100%;
}

.leaflet-popup-content-wrapper {
  border-radius: 10px;
}
</style>
</head>

<body>

<div id="map"></div>

<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>

<script>

const map = L.map('map', {
  zoomControl: true,
  worldCopyJump: true
}).setView([0, 0], 2);

const padrao = L.tileLayer(
  'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap contributors'
  }
);

const ciclista = L.tileLayer(
  'https://{s}.tile-cyclosm.openstreetmap.fr/cyclosm/{z}/{x}/{y}.png',
  {
    maxZoom: 20,
    attribution: '&copy; CyclOSM'
  }
);

const humanitaria = L.tileLayer(
  'https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png',
  {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap HOT'
  }
);

padrao.addTo(map);

L.control.layers({
  'Padrão': padrao,
  'Ciclístico': ciclista,
  'Humanitário': humanitaria
}).addTo(map);

const paises = [
  {
    nome: 'Brasil',
    coordenadas: [-14.235, -51.925]
  },
  {
    nome: 'Estados Unidos',
    coordenadas: [37.0902, -95.7129]
  },
  {
    nome: 'China',
    coordenadas: [35.8617, 104.1954]
  },
  {
    nome: 'Rússia',
    coordenadas: [61.524, 105.3188]
  },
  {
    nome: 'Reino Unido',
    coordenadas: [55.3781, -3.436]
  },
  {
    nome: 'Índia',
    coordenadas: [20.5937, 78.9629]
  }
];

paises.forEach(function(pais) {
  L.marker(pais.coordenadas)
    .addTo(map)
    .bindPopup('<b>' + pais.nome + '</b>');
});

setTimeout(function() {
  map.invalidateSize();
}, 500);

</script>

</body>
</html>
`;

// =====================================
// COMPONENTE PRINCIPAL
// =====================================

export default function Pagina3() {


  // NOTÍCIAS

  const [news, setNews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [erroNews, setErroNews] = useState(false);

  // PAÍSES

  const [paises, setPaises] = useState([]);
  const [loadingPaises, setLoadingPaises] = useState(true);
  const [erroPaises, setErroPaises] = useState(false);

  // PESQUISA

  const [busca, setBusca] = useState('');

  // =====================================
  // CARREGAR NOTÍCIAS GDELT
  // =====================================

 
// =====================================
// CARREGAR NOTÍCIAS GDELT
// COM PROTEÇÃO CONTRA HTTP 429
// =====================================

async function carregarNoticias() {

  // Impede requisições simultâneas
  if (requisicaoNoticias.current) {
    return;
  }

  requisicaoNoticias.current = true;

  setLoading(true);
  setErroNews(false);

  const esperar = (ms) =>
    new Promise(resolve => setTimeout(resolve, ms));

  try {

    const query = encodeURIComponent(
      'geopolitics OR "international relations" OR "global conflict"'
    );

    const url =
      'https://api.gdeltproject.org/api/v2/doc/doc' +
      `?query=${query}` +
      '&mode=ArtList' +
      '&format=json' +
      '&maxrecords=10' +
      '&sort=DateDesc' +
      '&timespan=7d';

    let respostaValida = false;

    // Até 3 tentativas
    for (let tentativa = 1; tentativa <= 3; tentativa++) {

      try {

        const response = await fetch(url);

        // Limitação de requisições
        if (response.status === 429) {

          if (tentativa === 3) {
            throw new Error(
              'GDELT limitou as requisições. Tente novamente mais tarde.'
            );
          }

          const retryAfter = response.headers.get('Retry-After');

          let tempoEspera = 5000 * Math.pow(2, tentativa - 1);

          if (retryAfter) {
            const segundos = Number(retryAfter);

            if (Number.isFinite(segundos) && segundos > 0) {
              tempoEspera = segundos * 1000;
            } else {
              const dataEspera = Date.parse(retryAfter);

              if (Number.isFinite(dataEspera)) {
                tempoEspera = Math.max(1000, dataEspera - Date.now());
              }
            }
          }

          console.log(
            `GDELT HTTP 429. Tentativa ${tentativa}. Aguardando ${tempoEspera / 1000} segundos.`
          );

          await esperar(tempoEspera);

          continue;
        }

        if (!response.ok) {
          throw new Error(
            `Erro GDELT: HTTP ${response.status}`
          );
        }

        const data = await response.json();

        if (!Array.isArray(data.articles)) {
          throw new Error(
            'Resposta inválida da API GDELT'
          );
        }

        const noticias = data.articles.filter(
          item => item.title && item.url
        );

        setNews(noticias);

        respostaValida = true;

        break;

      } catch (error) {

        // Erros diferentes de 429 não precisam ser repetidos
        if (
          !String(error.message).includes('429') ||
          tentativa === 3
        ) {
          throw error;
        }

      }

    }

    if (!respostaValida) {
      throw new Error('Não foi possível carregar as notícias.');
    }

  } catch (error) {

    console.error(
      'Erro ao carregar notícias:',
      error
    );

    setErroNews(true);

  } finally {

    setLoading(false);

    requisicaoNoticias.current = false;

  }
}


  // =====================================
  // CARREGAR PAÍSES REST COUNTRIES
  // =====================================




async function carregarPaises() {
  try {
    setLoadingPaises(true);
    setErroPaises(false);

    const url =
      'https://restcountries.com/v3.1/all' +
      '?fields=name,capital,flags,population,region,translations,cca3';

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`Erro HTTP ${response.status}`);
    }

    let data;

    try {
      data = await response.json();
    } catch (error) {
      throw new Error('A resposta da API não contém JSON válido');
    }

    if (!Array.isArray(data)) {
      throw new Error('A API não retornou uma lista de países');
    }

    const lista = data
      .filter((pais) => pais?.name?.common)
      .sort((a, b) =>
        (a.translations?.por?.common || a.name.common).localeCompare(
          b.translations?.por?.common || b.name.common,
          'pt-BR'
        )
      );

    if (lista.length === 0) {
      throw new Error('Nenhum país válido foi encontrado');
    }

    setPaises(lista);
  } catch (error) {
    console.error('Erro ao carregar países:', error);
    setPaises([]);
    setErroPaises(true);
  } finally {
    setLoadingPaises(false);
  }
}



  // =====================================
  // CARREGAMENTO INICIAL
  // =====================================

  useEffect(() => {

    carregarNoticias();
    carregarPaises();

  }, []);

  // =====================================
  // NORMALIZAR TEXTO
  // =====================================

  function normalizarTexto(texto) {

    return String(texto || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();

  }

  // =====================================
  // FILTRAR PAÍSES
  // =====================================

  const paisesFiltrados = paises.filter(pais => {

    const nomePortugues =
      pais.translations?.por?.common ||
      pais.name?.common ||
      '';

    const nomeOriginal = pais.name?.common || '';

    return (
      normalizarTexto(nomePortugues).includes(
        normalizarTexto(busca)
      ) ||
      normalizarTexto(nomeOriginal).includes(
        normalizarTexto(busca)
      )
    );

  });

  // =====================================
  // FORMATAR POPULAÇÃO
  // =====================================

  function formatarPopulacao(valor) {

    return Number(valor || 0).toLocaleString('pt-BR');

  }

  // =====================================
  // ABRIR LINKS
  // =====================================

  async function abrirLink(url) {

    if (!url) return;

    try {

      await Linking.openURL(url);

    } catch (error) {

      console.error('Erro ao abrir link:', error);

    }

  }

  // =====================================
  // INTERFACE
  // =====================================

  return (

    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >

      {/* APRESENTAÇÃO */}

      <Text style={styles.eyebrow}>
        SOBRE A GEOPOLÍTICA
      </Text>

      <Text style={styles.title}>
        Entender o mundo é compreender suas relações de poder.
      </Text>

      <Text style={styles.subtitle}>
        Conheça os interesses, as alianças e os conflitos que influenciam
        as decisões dos países e transformam o cenário internacional.
      </Text>

      {/* IMAGEM */}

      <View style={styles.imageCard}>

        <Image
          source={{
            uri: 'https://images.unsplash.com/photo-1521295121783-8a321d551ad2?w=1000',
          }}
          style={styles.image}
          resizeMode="cover"
        />

        <View style={styles.imageOverlay}>

          <Text style={styles.imageLabel}>
            CENÁRIO INTERNACIONAL
          </Text>

          <Text style={styles.imageTitle}>
            Um mundo conectado por interesses e desafios.
          </Text>

        </View>

      </View>

      {/* SOBRE A GEOPOLÍTICA */}

      <Text style={styles.sectionTitle}>
        O que é Geopolítica?
      </Text>

      <Text style={styles.paragraph}>
        A geopolítica é a área de estudo que analisa como a localização
        geográfica, os recursos naturais, a economia, a política e o poder
        influenciam as relações entre os países.
      </Text>

      <Text style={styles.paragraph}>
        Ela ajuda a compreender as disputas territoriais, os conflitos
        internacionais, as alianças entre governos e as estratégias utilizadas
        pelas grandes potências para ampliar sua influência.
      </Text>

      <Text style={styles.paragraph}>
        Atualmente, países como Estados Unidos, China e Rússia possuem grande
        influência nas decisões internacionais. Ao mesmo tempo, organizações
        como a ONU e grupos como os BRICS também participam das transformações
        mundiais.
      </Text>

      {/* NOTÍCIAS GDELT */}

      <Text style={styles.sectionTitle}>
        Radar Global (GDELT)
      </Text>

      <Text style={styles.paragraph}>
        Acompanhe notícias internacionais extraídas da API do GDELT.
      </Text>

      {loading ? (

        <View style={styles.loaderContainer}>

          <ActivityIndicator
            size="large"
            color="#D1AD69"
          />

          <Text style={styles.loaderText}>
            Carregando notícias...
          </Text>

        </View>

      ) : erroNews ? (

        <TouchableOpacity
          style={styles.newsCard}
          onPress={carregarNoticias}
        >

          <Ionicons
            name="refresh-circle-outline"
            size={25}
            color="#D1AD69"
          />

          <Text style={styles.newsTitle}>
            Não foi possível carregar as notícias.
            Toque aqui para tentar novamente.
          </Text>

        </TouchableOpacity>

      ) : news.length === 0 ? (

        <View style={styles.newsCard}>

          <Text style={styles.newsTitle}>
            Nenhuma notícia encontrada no momento.
          </Text>

        </View>

      ) : (

        news.map((item, index) => (

          <TouchableOpacity
            key={item.url || index}
            style={styles.newsCard}
            onPress={() => abrirLink(item.url)}
            disabled={!item.url}
          >

            <View style={styles.newsHeader}>

              <Ionicons
                name="newspaper-outline"
                size={18}
                color="#D1AD69"
              />

              <Text style={styles.newsDomain}>
                {item.domain || 'Notícia Global'}
              </Text>

            </View>

            <Text style={styles.newsTitle}>
              {item.title}
            </Text>

            <Text style={styles.newsDate}>
              {item.seendate
                ? `${item.seendate.substring(6, 8)}/${item.seendate.substring(4, 6)}/${item.seendate.substring(0, 4)}`
                : ''}
            </Text>

          </TouchableOpacity>

        ))

      )}

      {/* PAÍSES */}

      <Text style={styles.sectionTitle}>
        Explore os países
      </Text>

      <Text style={styles.paragraph}>
        Consulte informações atualizadas de países do mundo inteiro.
      </Text>

      {/* PESQUISA */}

      <TextInput
        style={styles.searchInput}
        placeholder="Pesquisar país..."
        placeholderTextColor="#8796A1"
        value={busca}
        onChangeText={setBusca}
        autoCapitalize="words"
      />

      {/* CARREGAMENTO DOS PAÍSES */}

      {loadingPaises ? (

        <View style={styles.loaderContainer}>

          <ActivityIndicator
            size="large"
            color="#D1AD69"
          />

          <Text style={styles.loaderText}>
            Carregando países...
          </Text>

        </View>

      ) : erroPaises ? (

        <TouchableOpacity
          style={styles.newsCard}
          onPress={carregarPaises}
        >

          <Ionicons
            name="refresh-circle-outline"
            size={25}
            color="#D1AD69"
          />

          <Text style={styles.newsTitle}>
            Erro ao carregar os países.
            Toque aqui para tentar novamente.
          </Text>

        </TouchableOpacity>

      ) : paisesFiltrados.length === 0 ? (

        <View style={styles.newsCard}>

          <Text style={styles.newsTitle}>
            Nenhum país encontrado.
          </Text>

        </View>

      ) : (

        paisesFiltrados.map((pais) => (

          <View
            key={pais.cca3}
            style={styles.countryCard}
          >

            {pais.flags?.png ? (

              <Image
                source={{ uri: pais.flags.png }}
                style={styles.flagImage}
                resizeMode="contain"
              />

            ) : (

              <View style={styles.flagFallback}>

                <Ionicons
                  name="flag-outline"
                  size={25}
                  color="#D1AD69"
                />

              </View>

            )}

            <View style={styles.countryInfo}>

              <Text style={styles.countryName}>
                {pais.translations?.por?.common ||
                  pais.name?.common ||
                  'País sem nome'}
              </Text>

              <Text style={styles.countryDetail}>
                Capital: {pais.capital?.[0] || 'Não informada'}
              </Text>

              <Text style={styles.countryDetail}>
                Continente: {pais.region || 'Não informado'}
              </Text>

              <Text style={styles.countryDetail}>
                População: {formatarPopulacao(pais.population)}
              </Text>

            </View>

          </View>

        ))

      )}
      
      {/* MAPA MUNDIAL */}

      <Text style={styles.sectionTitle}>
        Mapa Geopolítico Mundial
      </Text>

      <Text style={styles.paragraph}>
        Explore o cenário internacional por meio de um mapa interativo.
      </Text>

      <View style={styles.mapCard}>

        {Platform.OS === 'web' ? (

          <View style={styles.webMapFallback}>

            <Ionicons
              name="map-outline"
              size={42}
              color="#D1AD69"
            />

            <Text style={styles.webMapText}>
              Abra o mapa interativo no aplicativo móvel.
            </Text>

          </View>

        ) : (

          <WebView
            originWhitelist={['*']}
            source={{ html: mapaHTML }}
            javaScriptEnabled={true}
            domStorageEnabled={true}
            scrollEnabled={false}
            style={styles.map}
            onError={(event) => {
              console.error(
                'Erro no mapa:',
                event.nativeEvent
              );
            }}
          />

        )}

      </View>

      <Text style={styles.mapCaption}>
        Fonte cartográfica: OpenStreetMap contributors.
      </Text>

      {/* ELEMENTOS DA GEOPOLÍTICA */}

      <Text style={styles.sectionTitle}>
        Principais elementos da geopolítica
      </Text>

      {valores.map((item) => (

        <View
          style={styles.valueCard}
          key={item.titulo}
        >

          <View style={styles.valueIcon}>

            <Ionicons
              name={item.icon}
              size={24}
              color="#D1AD69"
            />

          </View>

          <View style={styles.valueContent}>

            <Text style={styles.valueTitle}>
              {item.titulo}
            </Text>

            <Text style={styles.valueDescription}>
              {item.descricao}
            </Text>

          </View>

        </View>

      ))}

      {/* BRASIL */}

      <View style={styles.brazilCard}>

        <View style={styles.brazilHeader}>

          <Ionicons
            name="flag-outline"
            size={25}
            color="#D1AD69"
          />

          <Text style={styles.brazilLabel}>
            DESTAQUE INTERNACIONAL
          </Text>

        </View>

        <Text style={styles.brazilTitle}>
          O Brasil no cenário mundial
        </Text>

        <Text style={styles.brazilDescription}>
          O Brasil possui importância estratégica na América Latina e no mundo.
          Sua economia, seus recursos naturais, sua participação nos BRICS e
          sua atuação diplomática contribuem para sua presença internacional.
        </Text>

      </View>

      {/* FRASE FINAL */}

      <View style={styles.quoteCard}>

        <Ionicons
          name="earth-outline"
          size={32}
          color="#D1AD69"
        />

        <Text style={styles.quote}>
          Compreender a geopolítica é entender que as decisões de um país
          podem transformar a realidade de todo o planeta.
        </Text>

      </View>

      {/* RODAPÉ */}

      <Text style={styles.footer}>
        GEOPOLÍTICA MUNDIAL • RELAÇÕES INTERNACIONAIS
      </Text>

    </ScrollView>

  );

}
const requisicaoNoticias = useRef(false);
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F6F8',
  },
  content: {
    paddingHorizontal: 23,
    paddingTop: 62,
    paddingBottom: 45,
  },
  eyebrow: {
    color: '#B08B4E',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 2,
  },
  title: {
    color: '#193447',
    fontSize: 31,
    fontWeight: '900',
    lineHeight: 39,
    marginTop: 12,
  },
  subtitle: {
    color: '#61727F',
    fontSize: 14,
    lineHeight: 23,
    marginTop: 12,
  },
  imageCard: {
    height: 225,
    borderRadius: 20,
    overflow: 'hidden',
    marginVertical: 27,
    backgroundColor: '#193D50',
  },
  image: {
    width: '100%',
    height: '100%',
    position: 'absolute',
  },
  imageOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    padding: 20,
    backgroundColor: 'rgba(12, 35, 53, 0.64)',
  },
  imageLabel: {
    color: '#E3C58C',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1.8,
  },
  imageTitle: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '900',
    lineHeight: 29,
    marginTop: 9,
  },
  sectionTitle: {
    color: '#193447',
    fontSize: 21,
    fontWeight: '900',
    marginBottom: 13,
    marginTop: 13,
  },
  paragraph: {
    color: '#61727F',
    fontSize: 13,
    lineHeight: 23,
    textAlign: 'justify',
    marginBottom: 13,
  },
  loaderContainer: {
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loaderText: {
    color: '#61727F',
    fontSize: 12,
    marginTop: 8,
  },
  newsCard: {
    backgroundColor: '#FFFFFF',
    padding: 15,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E5EAEE',
    marginBottom: 11,
  },
  newsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 8,
    marginBottom: 6,
  },
  newsDomain: {
    flex: 1,
    color: '#B08B4E',
    fontSize: 11,
    fontWeight: 'bold',
    textTransform: 'uppercase',
  },
  newsTitle: {
    color: '#193447',
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
  newsDate: {
    color: '#8796A1',
    fontSize: 10,
    marginTop: 6,
    textAlign: 'right',
  },
  searchInput: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5EAEE',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 13,
    color: '#193447',
    marginBottom: 15,
  },
  countryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E5EAEE',
    padding: 14,
    marginBottom: 11,
    columnGap: 13,
  },
  flagImage: {
    width: 75,
    height: 52,
    borderRadius: 6,
    backgroundColor: '#F3F6F8',
  },
  flagFallback: {
    width: 75,
    height: 52,
    borderRadius: 6,
    backgroundColor: '#E8EEF2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  countryInfo: {
    flex: 1,
  },
  countryName: {
    color: '#193447',
    fontSize: 15,
    fontWeight: '900',
    marginBottom: 5,
  },
  countryDetail: {
    color: '#61727F',
    fontSize: 11,
    marginTop: 3,
  },
  mapCard: {
    height: 380,
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5EAEE',
    marginBottom: 10,
  },
  map: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  mapCaption: {
    color: '#8796A1',
    fontSize: 10,
    marginBottom: 17,
  },
  valueCard: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 13,
    padding: 15,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5EAEE',
    marginBottom: 11,
  },
  valueIcon: {
    width: 47,
    height: 47,
    backgroundColor: '#193D50',
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  valueContent: {
    flex: 1,
  },
  valueTitle: {
    color: '#193447',
    fontSize: 14,
    fontWeight: 'bold',
  },
  valueDescription: {
    color: '#7A8993',
    fontSize: 11,
    lineHeight: 18,
    marginTop: 5,
  },
  brazilCard: {
    backgroundColor: '#193D50',
    padding: 20,
    borderRadius: 18,
    marginTop: 20,
  },
  brazilHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 10,
  },
  brazilLabel: {
    color: '#D1AD69',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1.5,
  },
  brazilTitle: {
    color: '#FFFFFF',
    fontSize: 21,
    fontWeight: '900',
    marginTop: 13,
  },
  brazilDescription: {
    color: '#D5E1E8',
    fontSize: 12,
    lineHeight: 21,
    marginTop: 9,
  },
  quoteCard: {
    backgroundColor: '#E7EDF1',
    padding: 23,
    borderRadius: 18,
    marginTop: 20,
    alignItems: 'center',
  },
  quote: {
    color: '#193447',
    fontSize: 15,
    lineHeight: 24,
    fontStyle: 'italic',
    textAlign: 'center',
    marginTop: 13,
    fontWeight: '600',
  },
  footer: {
    color: '#8796A1',
    fontSize: 9,
    textAlign: 'center',
    marginTop: 27,
    letterSpacing: 1,
  },
  webMapFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 25,
  },
  webMapText: {
    color: '#61727F',
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 10,
  },
});

