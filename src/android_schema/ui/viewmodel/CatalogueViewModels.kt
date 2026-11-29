package com.creativelayers.catalogue.ui.viewmodel

import androidx.lifecycle.SavedStateHandle
import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import com.creativelayers.catalogue.data.db.dao.CategoryWithCount
import com.creativelayers.catalogue.data.db.entity.BusinessProfile
import com.creativelayers.catalogue.data.db.entity.Category
import com.creativelayers.catalogue.data.db.entity.OrderNote
import com.creativelayers.catalogue.data.db.entity.OrderNoteItem
import com.creativelayers.catalogue.data.db.entity.OrderStatus
import com.creativelayers.catalogue.data.db.entity.Product
import com.creativelayers.catalogue.data.db.relation.OrderNoteWithItems
import com.creativelayers.catalogue.data.db.relation.ProductWithImages
import com.creativelayers.catalogue.data.repository.CategoryRepository
import com.creativelayers.catalogue.data.repository.OrderNoteRepository
import com.creativelayers.catalogue.data.repository.ProductRepository
import com.creativelayers.catalogue.data.repository.ProfileRepository
import kotlinx.coroutines.FlowPreview
import kotlinx.coroutines.flow.*
import kotlinx.coroutines.launch

// Sealed UI state classes
sealed interface UiState<out T> {
    data object Loading : UiState<Nothing>
    data class Success<T>(val data: T) : UiState<T>
    data class Error(val message: String) : UiState<Nothing>
}

data class CategoryManagementState(
    val sections: List<CategoryWithCount> = emptyList(),
    val uncategorizedCount: Int = 0
)

data class DraftOrderItem(
    val productId: Long,
    val productName: String,
    val price: Double,
    val imagePath: String?,
    val quantity: Int = 1
)

// 1. HomeViewModel with search, category filtering, and 300ms debounce
@OptIn(FlowPreview::class)
class HomeViewModel(private val productRepository: ProductRepository) : ViewModel() {
    private val _searchQuery = MutableStateFlow("")
    val searchQuery: StateFlow<String> = _searchQuery

    private val _selectedCategoryId = MutableStateFlow<Long?>(null)
    val selectedCategoryId: StateFlow<Long?> = _selectedCategoryId

    private val debouncedQuery = _searchQuery
        .debounce(300L)
        .distinctUntilChanged()

    val uiState: StateFlow<UiState<List<ProductWithImages>>> = combine(
        debouncedQuery,
        _selectedCategoryId
    ) { query, categoryId ->
        Pair(query, categoryId)
    }.flatMapLatest { (query, categoryId) ->
        productRepository.getFilteredProducts(categoryId = categoryId, query = query)
            .map<List<ProductWithImages>, UiState<List<ProductWithImages>>> { UiState.Success(it) }
            .catch { emit(UiState.Error(it.localizedMessage ?: "Unknown error")) }
    }.stateIn(
        scope = viewModelScope,
        started = SharingStarted.Lazily,
        initialValue = UiState.Loading
    )

    fun setSearchQuery(query: String) {
        _searchQuery.value = query
    }

    fun setSelectedCategory(categoryId: Long?) {
        _selectedCategoryId.value = categoryId
    }
}

// 2. ProductEditViewModel
class ProductEditViewModel(private val productRepository: ProductRepository) : ViewModel() {
    fun saveProduct(product: Product) {
        viewModelScope.launch {
            productRepository.insertProduct(product, emptyList())
        }
    }
}

// 3. ProductDetailViewModel
class ProductDetailViewModel(private val productRepository: ProductRepository, val productId: Long) : ViewModel() {
    // Detail view state
}

// 4. CategoryViewModel with counts, validation, safe delete -> Uncategorized, and reorder
class CategoryViewModel(private val categoryRepository: CategoryRepository) : ViewModel() {
    val uiState: StateFlow<UiState<CategoryManagementState>> = combine(
        categoryRepository.getCategoriesWithProductCount(),
        categoryRepository.getUncategorizedProductCount()
    ) { sections, uncategorizedCount ->
        UiState.Success(
            CategoryManagementState(
                sections = sections,
                uncategorizedCount = uncategorizedCount
            )
        ) as UiState<CategoryManagementState>
    }
        .catch { emit(UiState.Error(it.localizedMessage ?: "Error loading categories")) }
        .stateIn(
            scope = viewModelScope,
            started = SharingStarted.WhileSubscribed(5000),
            initialValue = UiState.Loading
        )

    private val _validationError = MutableStateFlow<String?>(null)
    val validationError: StateFlow<String?> = _validationError.asStateFlow()

    fun clearError() {
        _validationError.value = null
    }

    fun addCategory(name: String, onSuccess: () -> Unit = {}) {
        viewModelScope.launch {
            val result = categoryRepository.addCategory(name)
            result.onSuccess {
                _validationError.value = null
                onSuccess()
            }.onFailure {
                _validationError.value = it.message
            }
        }
    }

    fun renameCategory(section: CategoryWithCount, newName: String, onSuccess: () -> Unit = {}) {
        viewModelScope.launch {
            val result = categoryRepository.renameCategory(
                Category(id = section.id, name = section.name, sortOrder = section.sortOrder),
                newName
            )
            result.onSuccess {
                _validationError.value = null
                onSuccess()
            }.onFailure {
                _validationError.value = it.message
            }
        }
    }

    fun deleteCategory(section: CategoryWithCount) {
        viewModelScope.launch {
            categoryRepository.deleteCategory(
                Category(id = section.id, name = section.name, sortOrder = section.sortOrder)
            )
        }
    }

    fun reorderSections(fromIndex: Int, toIndex: Int, currentList: List<CategoryWithCount>) {
        if (fromIndex == toIndex || fromIndex !in currentList.indices || toIndex !in currentList.indices) return
        val mutable = currentList.toMutableList()
        val moved = mutable.removeAt(fromIndex)
        mutable.add(toIndex, moved)
        viewModelScope.launch {
            categoryRepository.reorderCategories(
                mutable.mapIndexed { idx, item ->
                    Category(id = item.id, name = item.name, sortOrder = idx + 1)
                }
            )
        }
    }
}

// 5. Shared DraftOrderViewModel (Order-Note Cart, NOT a payment cart)
class DraftOrderViewModel(
    private val orderNoteRepository: OrderNoteRepository,
    private val savedStateHandle: SavedStateHandle? = null
) : ViewModel() {

    private val _draftItems = MutableStateFlow<List<DraftOrderItem>>(emptyList())
    val draftItems: StateFlow<List<DraftOrderItem>> = _draftItems.asStateFlow()

    val totalItemCount: StateFlow<Int> = _draftItems
        .map { list -> list.sumOf { it.quantity } }
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), 0)

    val estimatedTotal: StateFlow<Double> = _draftItems
        .map { list -> list.sumOf { it.price * it.quantity } }
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), 0.0)

    private val _snackbarEvents = MutableSharedFlow<String>()
    val snackbarEvents: SharedFlow<String> = _snackbarEvents.asSharedFlow()

    fun addProduct(productWithImages: ProductWithImages) {
        val product = productWithImages.product
        val coverPath = productWithImages.images.minByOrNull { it.position }?.filePath

        _draftItems.update { current ->
            val existing = current.find { it.productId == product.id }
            if (existing != null) {
                current.map {
                    if (it.productId == product.id) it.copy(quantity = it.quantity + 1) else it
                }
            } else {
                current + DraftOrderItem(
                    productId = product.id,
                    productName = product.name,
                    price = product.price,
                    imagePath = coverPath,
                    quantity = 1
                )
            }
        }

        viewModelScope.launch {
            _snackbarEvents.emit("Added to order note")
        }
    }

    fun updateQuantity(productId: Long, newQuantity: Int) {
        _draftItems.update { current ->
            if (newQuantity <= 0) {
                current.filterNot { it.productId == productId }
            } else {
                current.map {
                    if (it.productId == productId) it.copy(quantity = newQuantity) else it
                }
            }
        }
    }

    fun removeItem(productId: Long) {
        _draftItems.update { current -> current.filterNot { it.productId == productId } }
    }

    fun clearDraft() {
        _draftItems.value = emptyList()
    }

    fun saveAsOrderNote(
        customerName: String,
        phone: String?,
        note: String,
        onSaved: (Long) -> Unit = {}
    ) {
        val itemsSnapshot = _draftItems.value
        if (itemsSnapshot.isEmpty()) return

        viewModelScope.launch {
            val orderNote = OrderNote(
                customerName = customerName.trim().ifEmpty { "Walk-in Customer" },
                phone = phone?.trim()?.takeIf { it.isNotEmpty() },
                note = note.trim(),
                status = OrderStatus.PENDING
            )
            val noteItems = itemsSnapshot.map { item ->
                OrderNoteItem(
                    orderNoteId = 0L,
                    productId = item.productId,
                    productNameSnapshot = item.productName,
                    priceSnapshot = item.price,
                    quantity = item.quantity
                )
            }
            orderNoteRepository.insertOrderNoteWithItems(orderNote, noteItems)
            clearDraft()
            _snackbarEvents.emit("Saved as order note")
            onSaved(0L)
        }
    }
}

// 6. OrderNotesViewModel (newest first, filter chips All/Pending/Done, search by customer name, swipe/tap toggle & delete)
class OrderNotesViewModel(private val orderNoteRepository: OrderNoteRepository) : ViewModel() {
    private val _searchQuery = MutableStateFlow("")
    val searchQuery: StateFlow<String> = _searchQuery.asStateFlow()

    private val _statusFilter = MutableStateFlow<OrderStatus?>(null) // null = All
    val statusFilter: StateFlow<OrderStatus?> = _statusFilter.asStateFlow()

    val uiState: StateFlow<UiState<List<OrderNoteWithItems>>> = combine(
        orderNoteRepository.getAllOrderNotes(),
        _searchQuery,
        _statusFilter
    ) { notes, query, status ->
        val filtered = notes.filter { entry ->
            val matchesStatus = status == null || entry.orderNote.status == status
            val trimmed = query.trim()
            val matchesCustomer = trimmed.isEmpty() ||
                entry.orderNote.customerName.contains(trimmed, ignoreCase = true)
            matchesStatus && matchesCustomer
        }.sortedByDescending { it.orderNote.createdAt }
        UiState.Success(filtered) as UiState<List<OrderNoteWithItems>>
    }
        .catch { emit(UiState.Error(it.localizedMessage ?: "Error loading orders")) }
        .stateIn(
            scope = viewModelScope,
            started = SharingStarted.WhileSubscribed(5000),
            initialValue = UiState.Loading
        )

    fun setSearchQuery(query: String) {
        _searchQuery.value = query
    }

    fun setStatusFilter(status: OrderStatus?) {
        _statusFilter.value = status
    }

    fun toggleStatus(orderNote: OrderNote) {
        viewModelScope.launch {
            orderNoteRepository.toggleStatus(orderNote)
        }
    }

    fun deleteOrderNote(orderNote: OrderNote) {
        viewModelScope.launch {
            orderNoteRepository.deleteOrderNote(orderNote)
        }
    }
}

// 7. NoteEditViewModel (create or edit note with snapshot items, manual product picker, or prefill from draft)
data class NoteEditFormState(
    val noteId: Long? = null,
    val customerName: String = "",
    val phone: String = "",
    val note: String = "",
    val status: OrderStatus = OrderStatus.PENDING,
    val items: List<OrderNoteItem> = emptyList(),
    val createdAt: Long = System.currentTimeMillis(),
    val customerNameError: String? = null,
    val isSaving: Boolean = false
) {
    val referenceTotal: Double
        get() = items.sumOf { it.priceSnapshot * it.quantity }
}

class NoteEditViewModel(
    private val orderNoteRepository: OrderNoteRepository,
    productRepository: ProductRepository,
    private val noteId: Long?
) : ViewModel() {

    private val _formState = MutableStateFlow(NoteEditFormState(noteId = noteId))
    val formState: StateFlow<NoteEditFormState> = _formState.asStateFlow()

    val availableProducts: StateFlow<List<ProductWithImages>> = productRepository.getAllProducts()
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    init {
        if (noteId != null) {
            viewModelScope.launch {
                val existing = orderNoteRepository.getOrderNoteByIdOnce(noteId)
                if (existing != null) {
                    _formState.value = NoteEditFormState(
                        noteId = existing.orderNote.id,
                        customerName = existing.orderNote.customerName,
                        phone = existing.orderNote.phone.orEmpty(),
                        note = existing.orderNote.note,
                        status = existing.orderNote.status,
                        items = existing.items,
                        createdAt = existing.orderNote.createdAt
                    )
                }
            }
        }
    }

    fun prefillFromDraft(draftItems: List<DraftOrderItem>) {
        if (noteId != null || _formState.value.items.isNotEmpty()) return
        val snapshotItems = draftItems.map { draft ->
            OrderNoteItem(
                orderNoteId = 0L,
                productId = draft.productId,
                productNameSnapshot = draft.productName,
                priceSnapshot = draft.price,
                quantity = draft.quantity
            )
        }
        _formState.update { it.copy(items = snapshotItems) }
    }

    fun updateCustomerName(value: String) {
        _formState.update { it.copy(customerName = value, customerNameError = null) }
    }

    fun updatePhone(value: String) {
        _formState.update { it.copy(phone = value) }
    }

    fun updateNoteText(value: String) {
        _formState.update { it.copy(note = value) }
    }

    fun updateStatus(status: OrderStatus) {
        _formState.update { it.copy(status = status) }
    }

    fun addProductFromPicker(productWithImages: ProductWithImages) {
        val product = productWithImages.product
        _formState.update { state ->
            val existing = state.items.find { it.productId == product.id }
            val updatedItems = if (existing != null) {
                state.items.map { item ->
                    if (item.productId == product.id) item.copy(quantity = item.quantity + 1) else item
                }
            } else {
                state.items + OrderNoteItem(
                    orderNoteId = state.noteId ?: 0L,
                    productId = product.id,
                    productNameSnapshot = product.name,
                    priceSnapshot = product.price,
                    quantity = 1
                )
            }
            state.copy(items = updatedItems)
        }
    }

    fun updateItemQuantity(index: Int, newQuantity: Int) {
        _formState.update { state ->
            val updated = state.items.toMutableList()
            if (index !in updated.indices) return@update state
            if (newQuantity <= 0) {
                updated.removeAt(index)
            } else {
                updated[index] = updated[index].copy(quantity = newQuantity)
            }
            state.copy(items = updated)
        }
    }

    fun removeItemAt(index: Int) {
        _formState.update { state ->
            val updated = state.items.toMutableList()
            if (index in updated.indices) updated.removeAt(index)
            state.copy(items = updated)
        }
    }

    fun saveOrderNote(onSaved: () -> Unit) {
        val state = _formState.value
        if (state.isSaving) return
        val trimmedCustomer = state.customerName.trim()
        if (trimmedCustomer.isEmpty()) {
            _formState.update { it.copy(customerNameError = "Customer name is required.") }
            return
        }

        _formState.update { it.copy(isSaving = true) }
        viewModelScope.launch {
            val entity = OrderNote(
                id = state.noteId ?: 0L,
                customerName = trimmedCustomer,
                phone = state.phone.trim().takeIf { it.isNotEmpty() },
                note = state.note.trim(),
                status = state.status,
                createdAt = state.createdAt
            )
            orderNoteRepository.saveOrderNoteWithItems(entity, state.items)
            _formState.update { it.copy(isSaving = false) }
            onSaved()
        }
    }
}

// 8. ProfileViewModel (Room persistence, private-storage logo copy, Indian phone validation)
data class ProfileFormValidation(
    val nameError: String? = null,
    val phoneError: String? = null,
    val isSaving: Boolean = false
)

class ProfileViewModel(private val profileRepository: ProfileRepository) : ViewModel() {
    val uiState: StateFlow<UiState<BusinessProfile?>> = profileRepository.getBusinessProfile()
        .map<BusinessProfile?, UiState<BusinessProfile?>> { UiState.Success(it ?: BusinessProfile(id = 1L)) }
        .catch { emit(UiState.Error(it.localizedMessage ?: "Error loading profile")) }
        .stateIn(
            scope = viewModelScope,
            started = SharingStarted.WhileSubscribed(5000),
            initialValue = UiState.Loading
        )

    private val _validation = MutableStateFlow(ProfileFormValidation())
    val validation: StateFlow<ProfileFormValidation> = _validation.asStateFlow()

    private val _savedEvent = MutableSharedFlow<String>()
    val savedEvent: SharedFlow<String> = _savedEvent.asSharedFlow()

    fun validateIndianPhone(raw: String): String? {
        val cleaned = raw.replace(Regex("[\\s\\-()]"), "")
        if (cleaned.isEmpty()) return null // optional unless entered
        val indianRegex = Regex("^(\\+91|91|0)?[6-9]\\d{9}$")
        return if (indianRegex.matches(cleaned)) {
            null
        } else {
            "Enter a valid 10-digit Indian phone number (e.g. +91 98765 43210)"
        }
    }

    fun importLogo(inputStream: java.io.InputStream, onResult: (String?) -> Unit = {}) {
        viewModelScope.launch {
            val res = profileRepository.updateLogo(inputStream)
            res.onSuccess { path ->
                onResult(path)
                _savedEvent.emit("Logo saved to private storage")
            }.onFailure {
                _savedEvent.emit("Failed to save logo")
            }
        }
    }

    fun saveProfile(
        name: String,
        phone: String,
        address: String,
        logoPath: String?
    ) {
        val trimmedName = name.trim()
        val nameErr = if (trimmedName.isEmpty()) "Business name is required." else null
        val phoneErr = validateIndianPhone(phone.trim())

        if (nameErr != null || phoneErr != null) {
            _validation.value = ProfileFormValidation(nameError = nameErr, phoneError = phoneErr)
            return
        }

        _validation.value = ProfileFormValidation(isSaving = true)
        viewModelScope.launch {
            profileRepository.saveProfile(
                name = trimmedName,
                phone = phone,
                address = address,
                logoPath = logoPath
            )
            _validation.value = ProfileFormValidation(isSaving = false)
            _savedEvent.emit("Business profile saved")
        }
    }

    fun updateProfile(profile: BusinessProfile) {
        viewModelScope.launch {
            profileRepository.updateProfile(profile)
        }
    }
}

// ViewModel Factories
class HomeViewModelFactory(private val repository: ProductRepository) : ViewModelProvider.Factory {
    override fun <T : ViewModel> create(modelClass: Class<T>): T {
        if (modelClass.isAssignableFrom(HomeViewModel::class.java)) {
            @Suppress("UNCHECKED_CAST")
            return HomeViewModel(repository) as T
        }
        throw IllegalArgumentException("Unknown ViewModel class")
    }
}

class CategoryViewModelFactory(private val repository: CategoryRepository) : ViewModelProvider.Factory {
    override fun <T : ViewModel> create(modelClass: Class<T>): T {
        if (modelClass.isAssignableFrom(CategoryViewModel::class.java)) {
            @Suppress("UNCHECKED_CAST")
            return CategoryViewModel(repository) as T
        }
        throw IllegalArgumentException("Unknown ViewModel class")
    }
}

class DraftOrderViewModelFactory(private val repository: OrderNoteRepository) : ViewModelProvider.Factory {
    override fun <T : ViewModel> create(modelClass: Class<T>): T {
        if (modelClass.isAssignableFrom(DraftOrderViewModel::class.java)) {
            @Suppress("UNCHECKED_CAST")
            return DraftOrderViewModel(repository) as T
        }
        throw IllegalArgumentException("Unknown ViewModel class")
    }
}

class OrderNotesViewModelFactory(private val repository: OrderNoteRepository) : ViewModelProvider.Factory {
    override fun <T : ViewModel> create(modelClass: Class<T>): T {
        if (modelClass.isAssignableFrom(OrderNotesViewModel::class.java)) {
            @Suppress("UNCHECKED_CAST")
            return OrderNotesViewModel(repository) as T
        }
        throw IllegalArgumentException("Unknown ViewModel class")
    }
}

class NoteEditViewModelFactory(
    private val orderNoteRepository: OrderNoteRepository,
    private val productRepository: ProductRepository,
    private val noteId: Long?
) : ViewModelProvider.Factory {
    override fun <T : ViewModel> create(modelClass: Class<T>): T {
        if (modelClass.isAssignableFrom(NoteEditViewModel::class.java)) {
            @Suppress("UNCHECKED_CAST")
            return NoteEditViewModel(orderNoteRepository, productRepository, noteId) as T
        }
        throw IllegalArgumentException("Unknown ViewModel class")
    }
}

class ProfileViewModelFactory(private val repository: ProfileRepository) : ViewModelProvider.Factory {
    override fun <T : ViewModel> create(modelClass: Class<T>): T {
        if (modelClass.isAssignableFrom(ProfileViewModel::class.java)) {
            @Suppress("UNCHECKED_CAST")
            return ProfileViewModel(repository) as T
        }
        throw IllegalArgumentException("Unknown ViewModel class")
    }
}

