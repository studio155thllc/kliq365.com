// Inside the putUser function

async function putUser(userData) {
    try {
        // Attempt to write to the database
        await database.write(userData);
    } catch (error) {
        // Log the error to the console or a logging system
        console.error('Database write failed:', error);
        // Optionally, you can also return a response or throw an error
        throw new Error('Database write operation failed');
    }
}