package com.creativelayers.catalogue.data.db.dao

import androidx.room.Dao
import androidx.room.Delete
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.Transaction
import androidx.room.Update
import com.creativelayers.catalogue.data.db.entity.OrderNote
import com.creativelayers.catalogue.data.db.entity.OrderNoteItem
import com.creativelayers.catalogue.data.db.entity.OrderStatus
import com.creativelayers.catalogue.data.db.relation.OrderNoteWithItems
import kotlinx.coroutines.flow.Flow

@Dao
interface OrderNoteDao {
    @Transaction
    @Query("SELECT * FROM order_notes ORDER BY createdAt DESC")
    fun getAllOrderNotes(): Flow<List<OrderNoteWithItems>>

    @Transaction
    @Query("SELECT * FROM order_notes WHERE status = :status ORDER BY createdAt DESC")
    fun getOrderNotesByStatus(status: OrderStatus): Flow<List<OrderNoteWithItems>>

    @Transaction
    @Query("SELECT * FROM order_notes WHERE id = :noteId LIMIT 1")
    fun getOrderNoteById(noteId: Long): Flow<OrderNoteWithItems?>

    @Transaction
    @Query("SELECT * FROM order_notes WHERE id = :noteId LIMIT 1")
    suspend fun getOrderNoteByIdOnce(noteId: Long): OrderNoteWithItems?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertOrderNote(orderNote: OrderNote): Long

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertOrderNoteItems(items: List<OrderNoteItem>)

    @Query("DELETE FROM order_note_items WHERE orderNoteId = :orderNoteId")
    suspend fun deleteItemsForNote(orderNoteId: Long)

    @Update
    suspend fun updateOrderNote(orderNote: OrderNote)

    @Query("UPDATE order_notes SET status = :status WHERE id = :noteId")
    suspend fun updateStatus(noteId: Long, status: OrderStatus)

    @Delete
    suspend fun deleteOrderNote(orderNote: OrderNote)

    @Transaction
    suspend fun replaceOrderNoteWithItems(orderNote: OrderNote, items: List<OrderNoteItem>): Long {
        val targetId = if (orderNote.id == 0L) {
            insertOrderNote(orderNote)
        } else {
            updateOrderNote(orderNote)
            deleteItemsForNote(orderNote.id)
            orderNote.id
        }
        val mappedItems = items.map { it.copy(id = 0L, orderNoteId = targetId) }
        if (mappedItems.isNotEmpty()) {
            insertOrderNoteItems(mappedItems)
        }
        return targetId
    }
}

