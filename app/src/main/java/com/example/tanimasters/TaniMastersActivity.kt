package com.example.tanimasters

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.viewModels
import com.example.tanimasters.game.common.GameType
import com.example.tanimasters.ui.GameMasterApp
import com.example.tanimasters.ui.theme.GameMasterTheme
import com.example.tanimasters.viewmodel.GameMasterViewModel

class TaniMastersActivity : ComponentActivity() {
    private val viewModel: GameMasterViewModel by viewModels()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        if (savedInstanceState == null) {
            when (intent?.getStringExtra(EXTRA_START_GAME)) {
                START_BARAH_TANI -> viewModel.openInitialGame(GameType.BARAH_TANI)
                START_TEEN_TANI -> viewModel.openInitialGame(GameType.TEEN_TANI)
            }
        }
        enableEdgeToEdge(
            statusBarStyle = SystemBarStyle.light(
                android.graphics.Color.TRANSPARENT,
                android.graphics.Color.TRANSPARENT
            ),
            navigationBarStyle = SystemBarStyle.light(
                android.graphics.Color.TRANSPARENT,
                android.graphics.Color.TRANSPARENT
            )
        )
        setContent {
            GameMasterTheme {
                GameMasterApp(viewModel = viewModel)
            }
        }
    }

    override fun onResume() {
        super.onResume()
        viewModel.onAppResume()
    }

    override fun onPause() {
        viewModel.onAppPause()
        super.onPause()
    }

    companion object {
        const val EXTRA_START_GAME = "start_game"
        const val START_BARAH_TANI = "barah_tani"
        const val START_TEEN_TANI = "teen_tani"
    }
}
