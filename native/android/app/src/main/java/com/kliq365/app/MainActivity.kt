package com.kliq365.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Notifications
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.Search
import androidx.compose.material3.Badge
import androidx.compose.material3.BadgedBox
import androidx.compose.material3.Card
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.lifecycle.viewmodel.compose.viewModel

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        AuthStore.init(applicationContext)
        setContent { KliqApp() }
    }
}

private val KliqDark = darkColorScheme(
    primary = Color(0xFF6B4FFA),
    background = Color(0xFF0B0B12),
    surface = Color(0xFF14141F),
)

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun KliqApp(vm: FeedViewModel = viewModel()) {
    val state by vm.state.collectAsState()
    var tab by rememberSaveable { mutableIntStateOf(0) }
    val scope = rememberCoroutineScope()
    val realtime = remember { RealtimeClient { event, _ -> vm.onRealtime(event) } }

    LaunchedEffect(Unit) {
        vm.refresh()
        realtime.start(scope)
    }

    MaterialTheme(colorScheme = KliqDark) {
        Scaffold(
            topBar = { TopAppBar(title = { Text("Kliq365") }) },
            bottomBar = {
                NavigationBar {
                    NavigationBarItem(
                        selected = tab == 0,
                        onClick = { tab = 0 },
                        icon = { Icon(Icons.Filled.Home, null) },
                        label = { Text("Home") },
                    )
                    NavigationBarItem(
                        selected = tab == 1,
                        onClick = { tab = 1 },
                        icon = { Icon(Icons.Filled.Search, null) },
                        label = { Text("Discover") },
                    )
                    NavigationBarItem(
                        selected = tab == 2,
                        onClick = { tab = 2 },
                        icon = {
                            BadgedBox(badge = { if (state.unread > 0) Badge { Text("${state.unread}") } }) {
                                Icon(Icons.Filled.Notifications, null)
                            }
                        },
                        label = { Text("Alerts") },
                    )
                    NavigationBarItem(
                        selected = tab == 3,
                        onClick = { tab = 3 },
                        icon = { Icon(Icons.Filled.Person, null) },
                        label = { Text("You") },
                    )
                }
            },
        ) { padding ->
            when (tab) {
                0 -> FeedList(state, vm, Modifier.padding(padding))
                else -> Text("Coming soon", Modifier.padding(padding).padding(24.dp))
            }
        }
    }
}

@Composable
fun FeedList(state: FeedUiState, vm: FeedViewModel, modifier: Modifier = Modifier) {
    LazyColumn(modifier = modifier.fillMaxSize()) {
        items(state.items, key = { it.postId }) { item ->
            LaunchedEffect(item.postId) {
                vm.track(item, "view")
                if (item.postId == state.items.lastOrNull()?.postId) vm.loadMore()
            }
            Card(Modifier.fillMaxWidth().padding(12.dp)) {
                Column(Modifier.padding(16.dp)) {
                    Text(item.reason.uppercase(), style = MaterialTheme.typography.labelSmall)
                    Text("Post ${item.postId.take(8)}", style = MaterialTheme.typography.titleMedium)
                    androidx.compose.foundation.layout.Row {
                        TextButton(onClick = { vm.track(item, "like") }) { Text("Like") }
                        TextButton(onClick = { vm.track(item, "comment") }) { Text("Comment") }
                        TextButton(onClick = { vm.track(item, "share") }) { Text("Share") }
                    }
                }
            }
        }
        if (state.loading) {
            item { CircularProgressIndicator(Modifier.padding(24.dp)) }
        }
    }
}
