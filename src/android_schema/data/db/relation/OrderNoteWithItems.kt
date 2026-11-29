package com.creativelayers.catalogue.data.db.relation

import androidx.room.Embedded
import androidx.room.Relation
import com.creativelayers.catalogue.data.db.entity.OrderNote
import com.creativelayers.catalogue.data.db.entity.OrderNoteItem

data class OrderNoteWithItems(
    @Embedded
    val orderNote: OrderNote,

    @Relation(
        parentColumn = "id",
        entityColumn = "orderNoteId"
    )
    val items: List<OrderNoteItem> = emptyList()
)
