package com.creativelayers.catalogue

import android.app.Application
import com.creativelayers.catalogue.di.AppContainer

class CreativeLayersApp : Application() {
    val container: AppContainer by lazy { AppContainer(this) }
}
