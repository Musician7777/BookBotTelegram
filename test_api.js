const axios = require('axios');

const options = {
    method: 'GET',
    url: 'https://annas-archive-api.p.rapidapi.com/search',
    params: {
        q: 'The Great Gatsby',
        page: '1',
        limit: '1', // Minimize output
        sort: 'mostRelevant',
        source: 'libgenLi, zLibrary'
    },
    headers: {
        'x-rapidapi-key': '8666c7ef83msh6b06c9e1758df6fp1091fejsnaa0e0fa774bd',
        'x-rapidapi-host': 'annas-archive-api.p.rapidapi.com'
    }
};

async function fetchData() {
    try {
        console.log('Testing general search...');
        const response = await axios.request(options);

        if (Array.isArray(response.data) && response.data.length > 0) {
            const firstResult = response.data[0];
            console.log('Keys in first result:', Object.keys(firstResult));
            console.log('Sample result:', JSON.stringify(firstResult, null, 2));
        } else if (response.data.books && response.data.books.length > 0) {
            const firstResult = response.data.books[0];
            console.log('Keys in first result (nested):', Object.keys(firstResult));
            console.log('Sample result:', JSON.stringify(firstResult, null, 2));
        } else {
            console.log('Structure:', Object.keys(response.data));
            console.log('Full Data:', JSON.stringify(response.data, null, 2));
        }
    } catch (error) {
        if (error.response) {
            console.error('API Error:', error.response.status);
            console.error('Data:', JSON.stringify(error.response.data, null, 2));
        } else {
            console.error('Error:', error.message);
        }
    }
}

fetchData();
