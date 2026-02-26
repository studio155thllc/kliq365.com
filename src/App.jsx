// Previous code...

try {
    const data = JSON.parse(localStorage.getItem('yourKey'));
    // Continue with the parsed data...
} catch (error) {
    if (error instanceof SyntaxError) {
        console.error('JSON parse error:', error);
    } else {
        console.error('Error retrieving data from localStorage:', error);
    }
}