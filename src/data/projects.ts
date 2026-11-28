export interface ArchitecturalDetail {
  id: string
  index: string
  category: string
  title: string
  subtitle: string
  description: string
  image: string
  aspect: 'portrait' | 'landscape' | 'wide'
  specs: string
}

export interface DevelopmentProject {
  id: string
  index: string
  name: string
  location: string
  typology: string
  status: string
  area: string
  floors: string
  year: string
  description: string
  image: string
  coordinates: string
}

export const METRICS = [
  {
    value: 18,
    suffix: '',
    unit: 'anos',
    label: 'de experiência em engenharia de alta complexidade',
    detail: 'Desde 2008 redefinindo o skyline contemporâneo',
  },
  {
    value: 42,
    suffix: '',
    unit: 'projetos',
    label: 'desenvolvidos com assinatura autoral',
    detail: 'Residenciais monumentais e torres corporativas',
  },
  {
    value: 850,
    suffix: ' mil',
    unit: 'm²',
    label: 'construídos com rigor estrutural milimétrico',
    detail: 'Concreto protendido, fachadas ativas e certificação LEED',
  },
  {
    value: 96,
    suffix: '%',
    unit: 'NPS',
    label: 'de satisfação dos clientes e investidores',
    detail: 'Entrega pontual e valorização patrimonial contínua',
  },
]

export const ARCHITECTURAL_DETAILS: ArchitecturalDetail[] = [
  {
    id: 'facade-main',
    index: '01',
    category: 'Fachada Contemporânea',
    title: 'Geometria em Equilíbrio',
    subtitle: 'Balanços estruturais e ritmo vertical',
    description:
      'Lajes em balanço de até 4,8 metros criam um jogo contínuo de luz e sombra ao longo do dia, transformando a fachada em uma escultura urbana viva.',
    image: '/images/facade-main.webp',
    aspect: 'portrait',
    specs: 'Laje protendida • Pé-direito 3,60m',
  },
  {
    id: 'concrete-glass',
    index: '02',
    category: 'Concreto & Vidro',
    title: 'Matéria em Estado Puro',
    subtitle: 'Concreto aparente grafite e bronze anodizado',
    description:
      'Fôrmas de madeira ripada imprimem textura tátil no concreto arquitetônico, emoldurado por perfis de alumínio em bronze fosco e vidro baixo-ferro.',
    image: '/images/detail-concrete-glass.webp',
    aspect: 'landscape',
    specs: 'Vidro duplo insulado • Controle solar 72%',
  },
  {
    id: 'aerial-view',
    index: '03',
    category: 'Implantação & Escala',
    title: 'Leitura Aérea do Volume',
    subtitle: 'Escalonamento orgânico e jardins suspensos',
    description:
      'O recuo progressivo dos pavimentos superiores reduz a carga de vento em 28% e abre terraços panorâmicos integrados à cobertura verde.',
    image: '/images/aerial-view.webp',
    aspect: 'wide',
    specs: 'Túnel de vento testado • Cota +148m',
  },
  {
    id: 'interior-luxury',
    index: '04',
    category: 'Interiores de Alto Padrão',
    title: 'Silêncio Espacial',
    subtitle: 'Travertino romano e iluminação indireta',
    description:
      'Plantas livres sem pilares intermediários permitem vãos de 14 metros com vista contínua em 270 graus e isolamento acústico de nível estúdio.',
    image: '/images/interior-luxury.webp',
    aspect: 'landscape',
    specs: 'Vão livre 14m • Atenuação 48 dB',
  },
  {
    id: 'amenity-lounge',
    index: '05',
    category: 'Áreas de Convivência',
    title: 'Horizonte Privativo',
    subtitle: 'Sky lounge e espelho d’água suspenso',
    description:
      'No 18º pavimento, o vazio arquitetônico abriga piscina de borda infinita aquecida, lareira em basalto e galeria de estar voltada ao pôr do sol.',
    image: '/images/amenity-lounge.webp',
    aspect: 'portrait',
    specs: 'Sky Deck • 1.200 m² de lazer elevado',
  },
  {
    id: 'landscape-garden',
    index: '06',
    category: 'Paisagismo Autoral',
    title: 'Natureza Esculpida',
    subtitle: 'Monólitos de basalto e oliveiras centenárias',
    description:
      'A transição entre a cidade e o embasamento ocorre por meio de espelhos d’água negros, caminhos de pedra bruta e vegetação nativa perene.',
    image: '/images/landscape-garden.webp',
    aspect: 'landscape',
    specs: 'Reuso pluvial 100% • Microclima passivo',
  },
]

export const DEVELOPMENTS: DevelopmentProject[] = [
  {
    id: 'vertex-one',
    index: '01',
    name: 'Vertex One',
    location: 'Jardins — São Paulo, SP',
    typology: 'Residencial Monumental',
    status: 'Em Construção • Entrega 2027',
    area: '420 a 980 m²',
    floors: '42 Pavimentos',
    year: '2027',
    description:
      'Nosso manifesto vertical. Torre escultórica com sacadas escalonadas em travertino, núcleo estrutural em concreto grafite e vistas desobstruídas para o skyline paulistano.',
    image: '/images/project-vertex-one.webp',
    coordinates: '23°33\'58"S 46°40\'12"W',
  },
  {
    id: 'horizon-residence',
    index: '02',
    name: 'Horizon Residence',
    location: 'Jurerê Internacional — Florianópolis, SC',
    typology: 'Boutique Costeiro',
    status: 'Lançamento Exclusivo',
    area: '310 a 640 m²',
    floors: '18 Pavimentos',
    year: '2028',
    description:
      'Horizontalidade elevada em terraços contínuos de pedra arenito, brises móveis de bronze e integração absoluta com a brisa marítima e a mata atlântica preservada.',
    image: '/images/project-horizon-residence.webp',
    coordinates: '27°26\'19"S 48°30\'04"W',
  },
  {
    id: 'altitude-corporate',
    index: '03',
    name: 'Altitude Corporate',
    location: 'Faria Lima — São Paulo, SP',
    typology: 'Torre Corporativa AAA',
    status: 'Concluído • 100% Locado',
    area: 'Lajes de 1.450 m²',
    floors: '36 Pavimentos',
    year: '2025',
    description:
      'Exoesqueleto estrutural diagonal em concreto de ultra-alto desempenho (UHPC), fachada ativa de dupla pele e certificação LEED Platinum no eixo financeiro.',
    image: '/images/project-altitude-corporate.webp',
    coordinates: '23°34\'42"S 46°41\'08"W',
  },
]
