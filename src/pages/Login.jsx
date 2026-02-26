// Adding proper error handling for JSON.parse in localStorage retrieval
try {
    const data = localStorage.getItem('someKey');
    if (data) {
        const parsedData = JSON.parse(data);
        // Process parsedData as needed
    }
} catch (error) {
    console.error('Error parsing JSON from localStorage:', error);
    // Handle the error as needed
}