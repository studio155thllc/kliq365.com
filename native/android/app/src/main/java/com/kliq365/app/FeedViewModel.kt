package com.kliq365.app

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import kotlinx.serialization.Serializable

@Serializable
data class SignalRequest(
    val postId: String,
    val authorId: String? = null,
    val kind: String,
    val dwellMs: Int = 0,
)

data class FeedUiState(
    val items: List<FeedItem> = emptyList(),
    val loading: Boolean = false,
    val error: String? = null,
    val unread: Int = 0,
)

class FeedViewModel : ViewModel() {
    private val _state = MutableStateFlow(FeedUiState())
    val state: StateFlow<FeedUiState> = _state.asStateFlow()

    private var cursor = 0
    private var reachedEnd = false

    fun refresh() {
        cursor = 0
        reachedEnd = false
        _state.value = _state.value.copy(items = emptyList())
        loadMore()
    }

    fun loadMore() {
        if (_state.value.loading || reachedEnd) return
        _state.value = _state.value.copy(loading = true, error = null)
        viewModelScope.launch {
            try {
                val page: FeedPage = KliqApi.get("/api/feed?cursor=$cursor&limit=20")
                if (page.items.isEmpty()) reachedEnd = true
                _state.value = _state.value.copy(
                    items = _state.value.items + page.items,
                    loading = false,
                )
                cursor = page.nextCursor
            } catch (e: Exception) {
                _state.value = _state.value.copy(loading = false, error = e.message)
            }
        }
    }

    /** Engagement beacon that feeds the server-side ranker. */
    fun track(item: FeedItem, kind: String, dwellMs: Int = 0) {
        viewModelScope.launch {
            runCatching {
                KliqApi.post<OkResponse>(
                    "/api/feed/signal",
                    Json.encodeToString(SignalRequest(item.postId, item.authorId, kind, dwellMs)),
                )
            }
        }
    }

    fun onRealtime(event: String) {
        if (event == "notifications") {
            _state.value = _state.value.copy(unread = _state.value.unread + 1)
        }
    }
}
