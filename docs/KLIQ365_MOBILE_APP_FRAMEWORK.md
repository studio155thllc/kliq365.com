# KLIQ365 Mobile App Development Framework

## Project Overview
Enterprise-grade mobile application framework for KLIQ365, following Meta's architectural patterns for scalable, performant iOS and Android applications.

## Tech Stack

### iOS Development
- **Primary Language**: Swift 5.9+
- **UI Framework**: SwiftUI + UIKit (hybrid approach)
- **Minimum iOS Version**: iOS 15.0+
- **Architecture**: MVVM + Clean Architecture

### Android Development
- **Primary Language**: Kotlin 1.9+
- **UI Framework**: Jetpack Compose + XML Views
- **Minimum Android Version**: API 26 (Android 8.0)+
- **Architecture**: MVVM + Clean Architecture

### Cross-Platform (Optional)
- **Framework**: React Native 0.73+ (for shared features)
- **Language**: TypeScript 5.0+

## Architecture Overview

### Layer Structure
```
┌─────────────────────────────────────┐
│     Presentation Layer (UI)          │
│  SwiftUI/Compose + ViewModels        │
├─────────────────────────────────────┤
│     Domain Layer (Business Logic)    │
│  Use Cases + Entities + Repositories │
├─────────────────────────────────────┤
│     Data Layer (Data Sources)        │
│  API + Database + Cache + Storage    │
└─────────────────────────────────────┘
```

### Core Components

#### 1. Networking Layer
```swift
// iOS - NetworkManager.swift
import Foundation
import Combine

protocol NetworkService {
    func request<T: Decodable>(_ endpoint: Endpoint) -> AnyPublisher<T, NetworkError>
}

class NetworkManager: NetworkService {
    private let session: URLSession
    private let baseURL: String = "https://api.kliq365.com/v1"
    
    init(session: URLSession = .shared) {
        self.session = session
    }
    
    func request<T: Decodable>(_ endpoint: Endpoint) -> AnyPublisher<T, NetworkError> {
        guard let url = endpoint.url(baseURL: baseURL) else {
            return Fail(error: NetworkError.invalidURL).eraseToAnyPublisher()
        }
        
        var request = URLRequest(url: url)
        request.httpMethod = endpoint.method.rawValue
        request.allHTTPHeaderFields = endpoint.headers
        request.httpBody = endpoint.body
        
        return session.dataTaskPublisher(for: request)
            .tryMap { data, response -> Data in
                guard let httpResponse = response as? HTTPURLResponse,
                      200...299 ~= httpResponse.statusCode else {
                    throw NetworkError.serverError
                }
                return data
            }
            .decode(type: T.self, decoder: JSONDecoder())
            .mapError { error -> NetworkError in
                if let networkError = error as? NetworkError {
                    return networkError
                }
                return NetworkError.decodingError
            }
            .eraseToAnyPublisher()
    }
}

// Endpoint Definition
enum Endpoint {
    case login(email: String, password: String)
    case getUserProfile(userId: String)
    case updateProfile(userId: String, data: ProfileData)
    case getMessages(page: Int, limit: Int)
    
    var path: String {
        switch self {
        case .login: return "/auth/login"
        case .getUserProfile(let userId): return "/users/\(userId)"
        case .updateProfile(let userId, _): return "/users/\(userId)"
        case .getMessages: return "/messages"
        }
    }
    
    var method: HTTPMethod {
        switch self {
        case .login, .updateProfile: return .post
        case .getUserProfile, .getMessages: return .get
        }
    }
    
    var headers: [String: String] {
        var headers = ["Content-Type": "application/json"]
        if let token = TokenManager.shared.accessToken {
            headers["Authorization"] = "Bearer \(token)"
        }
        return headers
    }
    
    var body: Data? {
        switch self {
        case .login(let email, let password):
            return try? JSONEncoder().encode(["email": email, "password": password])
        case .updateProfile(_, let data):
            return try? JSONEncoder().encode(data)
        default:
            return nil
        }
    }
}
```
```kotlin
// Android - NetworkManager.kt
package com.kliq365.app.data.network

import retrofit2.Retrofit
import retrofit2.converter.gson.GsonConverterFactory
import retrofit2.http.*
import okhttp3.OkHttpClient
import okhttp3.logging.HttpLoggingInterceptor
import java.util.concurrent.TimeUnit

interface ApiService {
    @POST("auth/login")
    suspend fun login(@Body credentials: LoginRequest): Response<AuthResponse>
    
    @GET("users/{userId}")
    suspend fun getUserProfile(@Path("userId") userId: String): Response<UserProfile>
    
    @PUT("users/{userId}")
    suspend fun updateProfile(
        @Path("userId") userId: String,
        @Body data: ProfileData
    ): Response<UserProfile>
    
    @GET("messages")
    suspend fun getMessages(
        @Query("page") page: Int,
        @Query("limit") limit: Int
    ): Response<MessagesResponse>
}

object NetworkManager {
    private const val BASE_URL = "https://api.kliq365.com/v1/"
    
    private val loggingInterceptor = HttpLoggingInterceptor().apply {
        level = HttpLoggingInterceptor.Level.BODY
    }
    
    private val authInterceptor = Interceptor { chain ->
        val original = chain.request()
        val requestBuilder = original.newBuilder()
            .header("Content-Type", "application/json")
        
        TokenManager.getAccessToken()?.let {
            requestBuilder.header("Authorization", "Bearer $it")
        }
        
        chain.proceed(requestBuilder.build())
    }
    
    private val client = OkHttpClient.Builder()
        .addInterceptor(loggingInterceptor)
        .addInterceptor(authInterceptor)
        .connectTimeout(30, TimeUnit.SECONDS)
        .readTimeout(30, TimeUnit.SECONDS)
        .build()
    
    val api: ApiService = Retrofit.Builder()
        .baseUrl(BASE_URL)
        .client(client)
        .addConverterFactory(GsonConverterFactory.create())
        .build()
        .create(ApiService::class.java)
}
```

#### 2. Local Database Layer
```swift
// iOS - DatabaseManager.swift (Core Data)
import CoreData

class DatabaseManager {
    static let shared = DatabaseManager()
    
    lazy var persistentContainer: NSPersistentContainer = {
        let container = NSPersistentContainer(name: "KLIQ365")
        container.loadPersistentStores { description, error in
            if let error = error {
                fatalError("Unable to load persistent stores: \(error)")
            }
        }
        return container
    }()
    
    var context: NSManagedObjectContext {
        return persistentContainer.viewContext
    }
    
    func saveContext() {
        if context.hasChanges {
            do {
                try context.save()
            } catch {
                print("Error saving context: \(error)")
            }
        }
    }
    
    // CRUD Operations
    func fetchMessages() -> [MessageEntity] {
        let request: NSFetchRequest<MessageEntity> = MessageEntity.fetchRequest()
        request.sortDescriptors = [NSSortDescriptor(key: "timestamp", ascending: false)]
        
        do {
            return try context.fetch(request)
        } catch {
            print("Error fetching messages: \(error)")
            return []
        }
    }
    
    func saveMessage(_ message: Message) {
        let entity = MessageEntity(context: context)
        entity.id = message.id
        entity.content = message.content
        entity.timestamp = message.timestamp
        entity.senderId = message.senderId
        saveContext()
    }
}
```
```kotlin
// Android - DatabaseManager.kt (Room)
package com.kliq365.app.data.local

import androidx.room.*
import kotlinx.coroutines.flow.Flow

@Database(entities = [MessageEntity::class, UserEntity::class], version = 1)
abstract class AppDatabase : RoomDatabase() {
    abstract fun messageDao(): MessageDao
    abstract fun userDao(): UserDao
    
    companion object {
        @Volatile
        private var INSTANCE: AppDatabase? = null
        
        fun getDatabase(context: Context): AppDatabase {
            return INSTANCE ?: synchronized(this) {
                val instance = Room.databaseBuilder(
                    context.applicationContext,
                    AppDatabase::class.java,
                    "kliq365_database"
                )
                .fallbackToDestructiveMigration()
                .build()
                INSTANCE = instance
                instance
            }
        }
    }
}

@Dao
interface MessageDao {
    @Query("SELECT * FROM messages ORDER BY timestamp DESC")
    fun getAllMessages(): Flow<List<MessageEntity>>
    
    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertMessage(message: MessageEntity)
    
    @Query("DELETE FROM messages WHERE id = :messageId")
    suspend fun deleteMessage(messageId: String)
}

@Entity(tableName = "messages")
data class MessageEntity(
    @PrimaryKey val id: String,
    val content: String,
    val timestamp: Long,
    val senderId: String,
    val isRead: Boolean = false
)
```

#### 3. Repository Pattern
```swift
// iOS - MessageRepository.swift
import Combine

protocol MessageRepository {
    func getMessages(page: Int) -> AnyPublisher<[Message], Error>
    func sendMessage(_ message: Message) -> AnyPublisher<Message, Error>
    func getLocalMessages() -> [Message]
}

class MessageRepositoryImpl: MessageRepository {
    private let networkService: NetworkService
    private let databaseManager: DatabaseManager
    
    init(networkService: NetworkService, databaseManager: DatabaseManager = .shared) {
        self.networkService = networkService
        self.databaseManager = databaseManager
    }
    
    func getMessages(page: Int) -> AnyPublisher<[Message], Error> {
        return networkService.request(.getMessages(page: page, limit: 20))
            .handleEvents(receiveOutput: { [weak self] (response: MessagesResponse) in
                // Cache messages locally
                response.messages.forEach { self?.databaseManager.saveMessage($0) }
            })
            .map { $0.messages }
            .eraseToAnyPublisher()
    }
    
    func sendMessage(_ message: Message) -> AnyPublisher<Message, Error> {
        // Implement send logic
        return Just(message)
            .setFailureType(to: Error.self)
            .eraseToAnyPublisher()
    }
    
    func getLocalMessages() -> [Message] {
        return databaseManager.fetchMessages().map { $0.toMessage() }
    }
}
```
```kotlin
// Android - MessageRepository.kt
package com.kliq365.app.domain.repository

import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

interface MessageRepository {
    suspend fun getMessages(page: Int): Result<List<Message>>
    suspend fun sendMessage(message: Message): Result<Message>
    fun getLocalMessages(): Flow<List<Message>>
}

class MessageRepositoryImpl(
    private val apiService: ApiService,
    private val messageDao: MessageDao
) : MessageRepository {
    
    override suspend fun getMessages(page: Int): Result<List<Message>> {
        return try {
            val response = apiService.getMessages(page, 20)
            if (response.isSuccessful && response.body() != null) {
                val messages = response.body()!!.messages
                // Cache locally
                messages.forEach { messageDao.insertMessage(it.toEntity()) }
                Result.success(messages)
            } else {
                Result.failure(Exception("Failed to fetch messages"))
            }
        } catch (e: Exception) {
            Result.failure(e)
        }
    }
    
    override suspend fun sendMessage(message: Message): Result<Message> {
        // Implement send logic
        return Result.success(message)
    }
    
    override fun getLocalMessages(): Flow<List<Message>> {
        return messageDao.getAllMessages().map { entities ->
            entities.map { it.toMessage() }
        }
    }
}
```

#### 4. ViewModel Layer
```swift
// iOS - MessagesViewModel.swift
import Combine
import SwiftUI

class MessagesViewModel: ObservableObject {
    @Published var messages: [Message] = []
    @Published var isLoading = false
    @Published var errorMessage: String?
    
    private let repository: MessageRepository
    private var cancellables = Set<AnyCancellable>()
    
    init(repository: MessageRepository) {
        self.repository = repository
        loadMessages()
    }
    
    func loadMessages() {
        isLoading = true
        repository.getMessages(page: 1)
            .receive(on: DispatchQueue.main)
            .sink(
                receiveCompletion: { [weak self] completion in
                    self?.isLoading = false
                    if case .failure(let error) = completion {
                        self?.errorMessage = error.localizedDescription
                    }
                },
                receiveValue: { [weak self] messages in
                    self?.messages = messages
                }
            )
            .store(in: &cancellables)
    }
    
    func sendMessage(content: String) {
        let message = Message(
            id: UUID().uuidString,
            content: content,
            timestamp: Date(),
            senderId: UserManager.shared.currentUserId
        )
        
        repository.sendMessage(message)
            .receive(on: DispatchQueue.main)
            .sink(
                receiveCompletion: { [weak self] completion in
                    if case .failure(let error) = completion {
                        self?.errorMessage = error.localizedDescription
                    }
                },
                receiveValue: { [weak self] sentMessage in
                    self?.messages.insert(sentMessage, at: 0)
                }
            )
            .store(in: &cancellables)
    }
}
```
```kotlin
// Android - MessagesViewModel.kt
package com.kliq365.app.presentation.messages

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.flow.*
import kotlinx.coroutines.launch

data class MessagesUiState(
    val messages: List<Message> = emptyList(),
    val isLoading: Boolean = false,
    val errorMessage: String? = null
)

class MessagesViewModel(
    private val repository: MessageRepository
) : ViewModel() {
    
    private val _uiState = MutableStateFlow(MessagesUiState())
    val uiState: StateFlow<MessagesUiState> = _uiState.asStateFlow()
    
    init {
        loadMessages()
        observeLocalMessages()
    }
    
    private fun observeLocalMessages() {
        viewModelScope.launch {
            repository.getLocalMessages()
                .collect { messages ->
                    _uiState.update { it.copy(messages = messages) }
                }
        }
    }
    
    fun loadMessages() {
        viewModelScope.launch {
            _uiState.update { it.copy(isLoading = true) }
            
            repository.getMessages(page = 1)
                .onSuccess { messages ->
                    _uiState.update {
                        it.copy(
                            messages = messages,
                            isLoading = false,
                            errorMessage = null
                        )
                    }
                }
                .onFailure { error ->
                    _uiState.update {
                        it.copy(
                            isLoading = false,
                            errorMessage = error.message
                        )
                    }
                }
        }
    }
    
    fun sendMessage(content: String) {
        viewModelScope.launch {
            val message = Message(
                id = UUID.randomUUID().toString(),
                content = content,
                timestamp = System.currentTimeMillis(),
                senderId = UserManager.currentUserId
            )
            
            repository.sendMessage(message)
                .onSuccess { sentMessage ->
                    _uiState.update {
                        it.copy(messages = listOf(sentMessage) + it.messages)
                    }
                }
                .onFailure { error ->
                    _uiState.update { it.copy(errorMessage = error.message) }
                }
        }
    }
}
```

#### 5. UI Layer
```swift
// iOS - MessagesView.swift
import SwiftUI

struct MessagesView: View {
    @StateObject private var viewModel: MessagesViewModel
    @State private var messageText = ""
    
    var body: some View {
        VStack {
            // Messages List
            ScrollView {
                LazyVStack(spacing: 12) {
                    ForEach(viewModel.messages) { message in
                        MessageRow(message: message)
                    }
                }
                .padding()
            }
            
            // Input Bar
            HStack {
                TextField("Type a message...", text: $messageText)
                    .textFieldStyle(RoundedBorderTextFieldStyle())
                
                Button(action: {
                    viewModel.sendMessage(content: messageText)
                    messageText = ""
                }) {
                    Image(systemName: "paperplane.fill")
                        .foregroundColor(.blue)
                }
                .disabled(messageText.isEmpty)
            }
            .padding()
        }
        .navigationTitle("Messages")
        .overlay {
            if viewModel.isLoading {
                ProgressView()
            }
        }
        .alert("Error", isPresented: .constant(viewModel.errorMessage != nil)) {
            Button("OK") {
                viewModel.errorMessage = nil
            }
        } message: {
            Text(viewModel.errorMessage ?? "")
        }
    }
}

struct MessageRow: View {
    let message: Message
    
    var body: some View {
        HStack {
            VStack(alignment: .leading, spacing: 4) {
                Text(message.content)
                    .font(.body)
                Text(message.timestamp.formatted())
                    .font(.caption)
                    .foregroundColor(.gray)
            }
            Spacer()
        }
        .padding()
        .background(Color.blue.opacity(0.1))
        .cornerRadius(12)
    }
}
```
```kotlin
// Android - MessagesScreen.kt
package com.kliq365.app.presentation.messages

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp

@Composable
fun MessagesScreen(
    viewModel: MessagesViewModel = viewModel()
) {
    val uiState by viewModel.uiState.collectAsState()
    var messageText by remember { mutableStateOf("") }
    
    Scaffold(
        topBar = {
            TopAppBar(title = { Text("Messages") })
        }
    ) { paddingValues ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(paddingValues)
        ) {
            // Messages List
            LazyColumn(
                modifier = Modifier.weight(1f),
                contentPadding = PaddingValues(16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                items(uiState.messages) { message ->
                    MessageItem(message = message)
                }
            }
            
            // Input Bar
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(16.dp),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                OutlinedTextField(
                    value = messageText,
                    onValueChange = { messageText = it },
                    placeholder = { Text("Type a message...") },
                    modifier = Modifier.weight(1f)
                )
                
                IconButton(
                    onClick = {
                        viewModel.sendMessage(messageText)
                        messageText = ""
                    },
                    enabled = messageText.isNotBlank()
                ) {
                    Icon(
                        imageVector = Icons.Default.Send,
                        contentDescription = "Send"
                    )
                }
            }
        }
        
        // Loading Indicator
        if (uiState.isLoading) {
            Box(
                modifier = Modifier.fillMaxSize(),
                contentAlignment = Alignment.Center
            ) {
                CircularProgressIndicator()
            }
        }
        
        // Error Dialog
        uiState.errorMessage?.let { error ->
            AlertDialog(
                onDismissRequest = { /* Handle dismiss */ },
                title = { Text("Error") },
                text = { Text(error) },
                confirmButton = {
                    TextButton(onClick = { /* Handle dismiss */ }) {
                        Text("OK")
                    }
                }
            )
        }
    }
}

@Composable
fun MessageItem(message: Message) {
    Surface(
        shape = MaterialTheme.shapes.medium,
        color = MaterialTheme.colorScheme.primaryContainer,
        modifier = Modifier.fillMaxWidth()
    ) {
        Column(
            modifier = Modifier.padding(16.dp)
        ) {
            Text(
                text = message.content,
                style = MaterialTheme.typography.bodyLarge
            )
            Spacer(modifier = Modifier.height(4.dp))
            Text(
                text = formatTimestamp(message.timestamp),
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }
    }
}
```

## Project Structure

### iOS
```
KLIQ365-iOS/
├── App/
│   ├── KLIQ365App.swift
│   └── AppDelegate.swift
├── Core/
│   ├── Network/
│   │   ├── NetworkManager.swift
│   │   ├── Endpoint.swift
│   │   └── NetworkError.swift
│   ├── Database/
│   │   ├── DatabaseManager.swift
│   │   └── Models/
│   ├── Utils/
│   └── Extensions/
├── Domain/
│   ├── Models/
│   ├── Repositories/
│   └── UseCases/
├── Presentation/
│   ├── Messages/
│   │   ├── MessagesView.swift
│   │   └── MessagesViewModel.swift
│   ├── Profile/
│   └── Common/
└── Resources/
    ├── Assets.xcassets
    └── Info.plist
```

### Android
```
kliq365-android/
├── app/
│   ├── src/
│   │   ├── main/
│   │   │   ├── java/com/kliq365/app/
│   │   │   │   ├── data/
│   │   │   │   │   ├── local/
│   │   │   │   │   ├── network/
│   │   │   │   │   └── repository/
│   │   │   │   ├── domain/
│   │   │   │   │   ├── model/
│   │   │   │   │   ├── repository/
│   │   │   │   │   └── usecase/
│   │   │   │   ├── presentation/
│   │   │   │   │   ├── messages/
│   │   │   │   │   ├── profile/
│   │   │   │   │   └── common/
│   │   │   │   └── KLIQ365Application.kt
│   │   │   ├── res/
│   │   │   └── AndroidManifest.xml
│   │   └── test/
│   └── build.gradle
└── build.gradle
```

## Dependency Injection

### iOS (using Resolver or manual DI)
```swift
// DependencyContainer.swift
class DependencyContainer {
    static let shared = DependencyContainer()
    
    private init() {}
    
    // Singletons
    lazy var networkService: NetworkService = NetworkManager()
    lazy var databaseManager: DatabaseManager = .shared
    
    // Repositories
    func makeMessageRepository() -> MessageRepository {
        return MessageRepositoryImpl(
            networkService: networkService,
            databaseManager: databaseManager
        )
    }
    
    // ViewModels
    func makeMessagesViewModel() -> MessagesViewModel {
        return MessagesViewModel(repository: makeMessageRepository())
    }
}
```

### Android (using Hilt)
```kotlin
// AppModule.kt
@Module
@InstallIn(SingletonComponent::class)
object AppModule {
    
    @Provides
    @Singleton
    fun provideApiService(): ApiService {
        return NetworkManager.api
    }
    
    @Provides
    @Singleton
    fun provideDatabase(@ApplicationContext context: Context): AppDatabase {
        return AppDatabase.getDatabase(context)
    }
    
    @Provides
    fun provideMessageDao(database: AppDatabase): MessageDao {
        return database.messageDao()
    }
    
    @Provides
    fun provideMessageRepository(
        apiService: ApiService,
        messageDao: MessageDao
    ): MessageRepository {
        return MessageRepositoryImpl(apiService, messageDao)
    }
}
```

## Real-time Features (WebSocket)

### iOS
```swift
// WebSocketManager.swift
import Foundation

class WebSocketManager: NSObject {
    static let shared = WebSocketManager()
    
    private var webSocketTask: URLSessionWebSocketTask?
    private let url = URL(string: "wss://api.kliq365.com/ws")!
    
    func connect() {
        let session = URLSession(configuration: .default)
        webSocketTask = session.webSocketTask(with: url)
        webSocketTask?.resume()
        receiveMessage()
    }
    
    func disconnect() {
        webSocketTask?.cancel(with: .goingAway, reason: nil)
    }
    
    func send(message: String) {
        let message = URLSessionWebSocketTask.Message.string(message)
        webSocketTask?.send(message) { error in
            if let error = error {
                print("WebSocket send error: \(error)")
            }
        }
    }
    
    private func receiveMessage() {
        webSocketTask?.receive { [weak self] result in
            switch result {
            case .success(let message):
                switch message {
                case .string(let text):
                    print("Received: \(text)")
                    NotificationCenter.default.post(
                        name: .newMessageReceived,
                        object: text
                    )
                case .data(let data):
                    print("Received data: \(data)")
                @unknown default:
                    break
                }
                self?.receiveMessage()
            case .failure(let error):
                print("WebSocket receive error: \(error)")
            }
        }
    }
}
```

### Android
```kotlin
// WebSocketManager.kt
import okhttp3.*

class WebSocketManager {
    private var webSocket: WebSocket? = null
    private val client = OkHttpClient()
    
    fun connect() {
        val request = Request.Builder()
            .url("wss://api.kliq365.com/ws")
            .build()
        
        webSocket = client.newWebSocket(request, object : WebSocketListener() {
            override fun onMessage(webSocket: WebSocket, text: String) {
                // Handle incoming message
                handleMessage(text)
            }
            
            override fun onFailure(webSocket: WebSocket, t: Throwable, response: Response?) {
                // Handle error
            }
        })
    }
    
    fun disconnect() {
        webSocket?.close(1000, "Goodbye")
    }
    
    fun send(message: String) {
        webSocket?.send(message)
    }
    
    private fun handleMessage(text: String) {
        // Parse and broadcast message
    }
}
```

## Push Notifications

### iOS
```swift
// NotificationManager.swift
import UserNotifications

class NotificationManager: NSObject, UNUserNotificationCenterDelegate {
    static let shared = NotificationManager()
    
    func requestAuthorization() {
        UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound, .badge]) { granted, error in
            if granted {
                DispatchQueue.main.async {
                    UIApplication.shared.registerForRemoteNotifications()
                }
            }
        }
    }
    
    func handleRemoteNotification(_ userInfo: [AnyHashable: Any]) {
        // Parse notification and handle accordingly
        if let messageId = userInfo["messageId"] as? String {
            // Navigate to message
        }
    }
}
```

### Android
```kotlin
// FirebaseMessagingService.kt
import com.google.firebase.messaging.FirebaseMessagingService
import com.google.firebase.messaging.RemoteMessage

class KLIQ365MessagingService : FirebaseMessagingService() {
    
    override fun onNewToken(token: String) {
        // Send token to server
        sendTokenToServer(token)
    }
    
    override fun onMessageReceived(remoteMessage: RemoteMessage) {
        remoteMessage.notification?.let {
            showNotification(it.title, it.body)
        }
        
        remoteMessage.data.let {
            handleDataPayload(it)
        }
    }
    
    private fun showNotification(title: String?, body: String?) {
        // Create and show notification
    }
}
```

## Analytics Integration
```swift
// iOS - AnalyticsManager.swift
class AnalyticsManager {
    static let shared = AnalyticsManager()
    
    func logEvent(_ name: String, parameters: [String: Any]? = nil) {
        // Firebase Analytics
        // Analytics.logEvent(name, parameters: parameters)
        
        // Custom analytics
        print("Event: \(name), Parameters: \(parameters ?? [:])")
    }
    
    func setUserProperty(_ value: String, forName name: String) {
        // Analytics.setUserProperty(value, forName: name)
    }
}
```
```kotlin
// Android - AnalyticsManager.kt
object AnalyticsManager {
    fun logEvent(name: String, parameters: Bundle? = null) {
        // Firebase Analytics
        // FirebaseAnalytics.getInstance(context).logEvent(name, parameters)
        
        // Custom analytics
        Log.d("Analytics", "Event: $name, Parameters: $parameters")
    }
    
    fun setUserProperty(name: String, value: String) {
        // FirebaseAnalytics.getInstance(context).setUserProperty(name, value)
    }
}
```

## Testing Strategy

### Unit Tests
```swift
// iOS - MessageViewModelTests.swift
import XCTest
@testable import KLIQ365

class MessageViewModelTests: XCTestCase {
    var viewModel: MessagesViewModel!
    var mockRepository: MockMessageRepository!
    
    override func setUp() {
        super.setUp()
        mockRepository = MockMessageRepository()
        viewModel = MessagesViewModel(repository: mockRepository)
    }
    
    func testLoadMessages() {
        // Given
        let expectedMessages = [Message.mock()]
        mockRepository.messagesToReturn = expectedMessages
        
        // When
        viewModel.loadMessages()
        
        // Then
        XCTAssertEqual(viewModel.messages.count, 1)
        XCTAssertEqual(viewModel.messages.first?.content, expectedMessages.first?.content)
    }
}
```
```kotlin
// Android - MessageViewModelTest.kt
@Test
fun `loadMessages updates ui state with messages`() = runTest {
    // Given
    val expectedMessages = listOf(Message.mock())
    coEvery { repository.getMessages(any()) } returns Result.success(expectedMessages)
    
    // When
    viewModel.loadMessages()
    
    // Then
    val uiState = viewModel.uiState.value
    assertEquals(expectedMessages, uiState.messages)
    assertFalse(uiState.isLoading)
}
```

## Build & Deployment

### iOS (Fastlane)
```ruby
# Fastfile
default_platform(:ios)

platform :ios do
  desc "Build and upload to TestFlight"
  lane :beta do
    increment_build_number
    build_app(scheme: "KLIQ365")
    upload_to_testflight
  end
  
  desc "Release to App Store"
  lane :release do
    build_app(scheme: "KLIQ365")
    upload_to_app_store
  end
end
```

### Android (Gradle)
```gradle
// app/build.gradle
android {
    signingConfigs {
        release {
            storeFile file(KEYSTORE_FILE)
            storePassword KEYSTORE_PASSWORD
            keyAlias KEY_ALIAS
            keyPassword KEY_PASSWORD
        }
    }
    
    buildTypes {
        release {
            minifyEnabled true
            proguardFiles getDefaultProguardFile('proguard-android-optimize.txt'), 'proguard-rules.pro'
            signingConfig signingConfigs.release
        }
    }
}
```

## Configuration Files

### iOS - Info.plist additions
```xml
<key>NSAppTransportSecurity</key>
<dict>
    <key>NSAllowsArbitraryLoads</key>
    <false/>
</dict>
<key>UIBackgroundModes</key>
<array>
    <string>remote-notification</string>
    <string>fetch</string>
</array>
```

### Android - AndroidManifest.xml additions
```xml
<uses-permission android:name="android.permission.INTERNET" />
<uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />

<application>
    <service
        android:name=".KLIQ365MessagingService"
        android:exported="false">
        <intent-filter>
            <action android:name="com.google.firebase.MESSAGING_EVENT" />
        </intent-filter>
    </service>
</application>
```

## Performance Optimization

1. **Image Caching**: Use SDWebImage (iOS) / Coil (Android)
2. **Memory Management**: Proper lifecycle handling
3. **Network Optimization**: Request batching, compression
4. **Database Indexing**: Optimize queries
5. **Lazy Loading**: Implement pagination
6. **Code Splitting**: Modularize features

## Security Best Practices

1. **Certificate Pinning**
2. **Encrypted Storage** (Keychain/Keystore)
3. **ProGuard/R8** for Android
4. **Jailbreak/Root Detection**
5. **API Key Protection**
6. **HTTPS Only**

## CI/CD Pipeline

### GitHub Actions
```yaml
name: iOS Build
on: [push]
jobs:
  build:
    runs-on: macos-latest
    steps:
      - uses: actions/checkout@v2
      - name: Build
        run: xcodebuild -scheme KLIQ365 -sdk iphonesimulator
```

---

## Getting Started with Cursor

1. Clone this framework into your project
2. Install dependencies (CocoaPods/SPM for iOS, Gradle for Android)
3. Configure API endpoints in NetworkManager
4. Set up database schemas
5. Implement authentication flow
6. Build and test

## Next Steps

- Implement specific KLIQ365 features
- Add biometric authentication
- Integrate payment systems
- Implement offline-first architecture
- Add comprehensive error handling
- Set up monitoring and crash reporting
