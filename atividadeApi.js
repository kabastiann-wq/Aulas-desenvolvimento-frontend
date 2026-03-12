/*Para executar o programa utilizar o open with live server*/
/* Lista com as músicas escolhidas para a playlist*/
const minhasMusicas = [
    "baile inolvidable bad bunny",
    "man child sabrina carpenter",
    "Sports car tate mcrae",
    "We are the people empire of the sun",
    "Dracula tame impala",
    "you will see quarterhead",
    "highest in the room travis scott",
    "505 arctic monkeys",
    "drugs n hella melodies don toliver kali uchis",
    "da fonk mochakk joni"
];

/*Variável para armazenar os dados*/
let allTracks = [];

/*Seleção dos elementos do DOM*/
const listContainer = document.getElementById('music-list');
const detailArea = document.getElementById('detail-area');
const detailContent = document.getElementById('music-detail-content');
const searchInput = document.getElementById('search-input');

/*Estados de UI*/
const loadingState = document.getElementById('loading-state');
const errorState = document.getElementById('error-state');
const emptyState = document.getElementById('empty-state');

/* 1) Função de carregamento de dados (Usando Promise.all para fazer buscas)
 * Justificativa: Como escolhi 10 músicas diferentes, foi criado um array de Promises para buscar cada uma delas ao mesmo tempo. O `Promise.all` garante que 
 a interface só renderize quando todas as 10 buscas terminarem, otimizando o tempo.*/
async function loadItems() {
    /*a) Ativa o loading e esconde os outros*/
    loadingState.classList.remove('hidden');
    errorState.classList.add('hidden');
    emptyState.classList.add('hidden');
    listContainer.innerHTML = '';
    detailArea.classList.add('hidden');

    try {
        /* b) Monta os fetchs para cada música*/
        const fetchPromises = minhasMusicas.map(musica => {
            const url = `https://corsproxy.io/?https://api.deezer.com/search?q=${encodeURIComponent(musica)}&limit=5`;
            return fetch(url).then(res => {
                if (!res.ok) throw new Error('HTTP ' + res.status);
                return res.json();
            });
        });

        /*Aguarda todas as requisições terminarem juntas*/
        const resultados = await Promise.all(fetchPromises);

        /* c) Procura as versões da música do artista certo*/
        allTracks = resultados.map((dados, index) => {
            if (!dados.data || dados.data.length === 0) return undefined;
            
            /* Pega o nome digitado na lista para comparar*/
            const buscaOriginal = minhasMusicas[index].toLowerCase();
            
            /*Procura uma versão que tenha preview do áudio*/
                const versaoCorretaComAudio = dados.data.find(track => {
                const nomeArtistaDeezer = track.artist.name.toLowerCase();
                const temAudio = track.preview && track.preview !== "";
                const artistaBate = buscaOriginal.includes(nomeArtistaDeezer) || nomeArtistaDeezer.includes(buscaOriginal);
                
                return temAudio && artistaBate;
            });
            
            /*Se achar a versão certa com áudio, usa ela. Se não, mostra a primeira opção original.*/
            return versaoCorretaComAudio || dados.data[0];
        }).filter(track => track !== undefined);

        /* d) Renderiza a lista na tela*/
        renderList(allTracks);

    } catch (err) {
       /*f) Em caso de erro, mostra a mensagem e registra no console*/
        console.error('Erro ao buscar as músicas personalizadas:', err);
        errorState.classList.remove('hidden');
    } finally {
        /*e) Desativa o loading, independentemente de sucesso ou erro*/
        loadingState.classList.add('hidden');
    }
}

/* 2a) Função para renderizar a lista*/
function renderList(items) {
    listContainer.innerHTML = ''; /*Limpa a lista atual*/

    if (items.length === 0) {
        emptyState.classList.remove('hidden');
        return;
    } else {
        emptyState.classList.add('hidden');
    }

    items.forEach(item => {
        const li = document.createElement('li');
        li.className = 'music-card';
        /*Exibe o título e o nome do artista*/
        li.innerHTML = `<strong>${item.title}</strong> <br> <small>${item.artist.name}</small>`;
        
        /*Adiciona evento de clique para mostrar os detalhes*/
        li.addEventListener('click', () => renderDetail(item));
        
        listContainer.appendChild(li);
    });
}

/*2b) Função para renderizar o detalhe de um item selecionado*/
function renderDetail(item) {
    detailArea.classList.remove('hidden'); /*Mostra a área dos detalhes*/
    
    /*Verifica se a Deezer liberou o trecho de áudio para as músicas da lista*/
    let playerDeAudio = '';
    if (item.preview) {
        /*Se tem áudio, monta o player normal*/
        playerDeAudio = `
            <audio controls src="${item.preview}">
                Seu navegador não suporta o elemento de áudio.
            </audio>
        `;
    } else {
        /*Se não tem, mostra uma mensagem*/
        playerDeAudio = `
            <p style="color: #a482d4; font-weight: bold; margin-top: 15px;">
                🔇 Trecho de áudio indisponível por direitos autorais.
            </p>
        `;
    }

    /*Capa do álbum, título, artista e player ou a mensagem*/
    detailContent.innerHTML = `
        <div class="detail-card">
            <img src="${item.album.cover_xl}" alt="Capa do álbum ${item.album.title}">
            <h3>${item.title}</h3>
            <p><strong>Artista:</strong> ${item.artist.name}</p>
            <p><strong>Álbum:</strong> ${item.album.title}</p>
            ${playerDeAudio}
        </div>
    `;
}

/* 3) Busca/Filtro (Client-side)
Justificativa: como há uma lista fechada e personalizada na memória, usar o filtro no lado do cliente é uma escolha que evita consumo 
 desnecessário de rede e a resposta na digitação fica acontece no momento*/
searchInput.addEventListener('input', (e) => {
    const termoBusca = e.target.value.toLowerCase(); /*pega o que foi digitado em minúsculas*/
    
    /* filtro da lista original verificando se o título da música ou o nome do artista inclui o termo*/
    const itensFiltrados = allTracks.filter(track => 
        track.title.toLowerCase().includes(termoBusca) || 
        track.artist.name.toLowerCase().includes(termoBusca)
    );
    
    renderList(itensFiltrados); /*Atualiza a tela com os itens filtrados*/
});

/*Inicia a aplicação carregando a playlist que escolhi as múscias*/
loadItems();