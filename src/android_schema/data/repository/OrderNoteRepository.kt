package com.creativelayers.catalogue.data.repository

import com.creativelayers.catalogue.data.db.dao.OrderNoteDao
import com.creativelayers.catalogue.data.db.entity.OrderNote
import com.creativelayers.catalogue.data.db.entity.OrderNoteItem
import com.creativelayers.catalogue.data.db.entity.OrderStatus
import com.creativelayers.catalogue.data.db.relation.OrderNoteWithItems
import kotlinx.coroutines.flow.Flow

class OrderNoteRepository(private val orderNoteDao: OrderNoteDao) {
    fun getAllOrderNotes(): Flow<List<OrderNoteWithItems>> = orderNoteDao.getAllOrderNotes()

    fun getOrderNotesByStatus(status: OrderStatus): Flow<List<OrderNoteWithItems>> =
        orderNoteDao.getOrderNotesByStatus(status)

    fun getOrderNoteById(noteId: Long): Flow<OrderNoteWithItems?> =
        orderNoteDao.getOrderNoteById(noteId)

    suspend fun getOrderNoteByIdOnce(noteId: Long): OrderNoteWithItems? =
        orderNoteDao.getOrderNoteByIdOnce(noteId)

    suspend fun insertOrderNoteWithItems(orderNote: OrderNote, items: List<OrderNoteItem>): Long {
        return orderNoteDao.replaceOrderNoteWithItems(orderNote, items)
    }

    suspend fun saveOrderNoteWithItems(orderNote: OrderNote, items: List<OrderNoteItem>): Long {
        return orderNoteDao.replaceOrderNoteWithItems(orderNote, items)
    }

    suspend fun updateOrderNote(orderNote: OrderNote) = orderNoteDao.updateOrderNote(orderNote)

    suspend fun toggleStatus(orderNote: OrderNote) {
        val next = if (orderNote.status == OrderStatus.PENDING) OrderStatus.DONE else OrderStatus.PENDING
        orderNoteDao.updateStatus(orderNote.id, next)
    }

    suspend fun deleteOrderNote(orderNote: OrderNote) = orderNoteDao.deleteOrderNote(orderNote)
}

