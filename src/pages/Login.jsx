try {
    const data = JSON.parse(localStorage.getItem('kliq365-sync-storage'));
    // use the data as needed
} catch (error) {
    console.error('Error parsing JSON from localStorage:', error);
}