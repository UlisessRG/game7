import socketio
import time

class socket_library:
    """Librería personalizada para probar WebSockets con Socket.io"""

    ROBOT_LIBRARY_SCOPE = 'TEST'

    def __init__(self):
        self.clients = {}
        self.events = {}

    # ─── Conexión ─────────────────────────────────────────────────────────────

    def connect_player(self, player_id, url='http://localhost:3000'):
        """Conecta un jugador al servidor WebSocket"""
        sio = socketio.Client()
        self.clients[player_id] = sio
        self.events[player_id] = {}

        @sio.on('waiting')
        def on_waiting(data):
            self.events[player_id]['waiting'] = data

        @sio.on('gameStart')
        def on_game_start(data):
            self.events[player_id]['gameStart'] = data

        @sio.on('gameUpdate')
        def on_game_update(data):
            self.events[player_id]['gameUpdate'] = data

        @sio.on('gameOver')
        def on_game_over(data):
            self.events[player_id]['gameOver'] = data

        @sio.on('opponentDisconnected')
        def on_disconnect(data):
            self.events[player_id]['opponentDisconnected'] = data

        sio.connect(url)
        time.sleep(0.5)
        print(f"✅ Jugador '{player_id}' conectado")

    def disconnect_player(self, player_id):
        """Desconecta un jugador del servidor"""
        if player_id in self.clients:
            self.clients[player_id].disconnect()
            del self.clients[player_id]
            del self.events[player_id]
            print(f"❌ Jugador '{player_id}' desconectado")

    def disconnect_all_players(self):
        """Desconecta todos los jugadores"""
        for player_id in list(self.clients.keys()):
            self.disconnect_player(player_id)

    # ─── Acciones ─────────────────────────────────────────────────────────────

    def send_letter(self, player_id, letter):
        """El jugador envía una letra al servidor"""
        self.clients[player_id].emit('guessLetter', {'letter': letter})
        time.sleep(0.3)
        print(f"🔤 '{player_id}' envió la letra '{letter}'")

    def wait_for_event(self, player_id, event_name, timeout=5):
        """Espera hasta que llegue un evento específico"""
        elapsed = 0
        while elapsed < timeout:
            if event_name in self.events[player_id]:
                print(f"📩 Evento '{event_name}' recibido por '{player_id}'")
                return self.events[player_id][event_name]
            time.sleep(0.2)
            elapsed += 0.2
        raise AssertionError(f"Timeout: el evento '{event_name}' no llegó en {timeout}s")

    # ─── Verificaciones ───────────────────────────────────────────────────────

    def event_should_exist(self, player_id, event_name):
        """Verifica que el jugador recibió un evento"""
        if event_name not in self.events[player_id]:
            raise AssertionError(f"El jugador '{player_id}' no recibió el evento '{event_name}'")

    def event_should_not_exist(self, player_id, event_name):
        """Verifica que el jugador NO recibió un evento"""
        if event_name in self.events[player_id]:
            raise AssertionError(f"El jugador '{player_id}' recibió '{event_name}' pero no debería")

    def game_state_should_have_attempts(self, player_id, expected_attempts):
        """Verifica el número de intentos fallidos"""
        state = self.events[player_id].get('gameUpdate') or self.events[player_id].get('gameStart')
        if state is None:
            raise AssertionError(f"No hay estado de juego para '{player_id}'")
        actual = state.get('yourAttempts', 0)
        if actual != int(expected_attempts):
            raise AssertionError(f"Intentos esperados: {expected_attempts}, actuales: {actual}")

    def game_should_be_over(self, player_id):
        """Verifica que la partida terminó"""
        self.event_should_exist(player_id, 'gameOver')
        state = self.events[player_id]['gameOver']
        if not state.get('gameOver'):
            raise AssertionError(f"El juego no está marcado como terminado para '{player_id}'")

    def actual_word_should_be_present(self, player_id):
        """Verifica que se envió la palabra real al terminar"""
        state = self.events[player_id].get('gameOver')
        if not state:
            raise AssertionError("No se recibió gameOver")
        if not state.get('actualWord'):
            raise AssertionError("La palabra real no está en el estado final")
        print(f"📖 Palabra real recibida: {state['actualWord']}")

    def get_hidden_word(self, player_id):
        """Retorna la palabra oculta actual del jugador"""
        state = self.events[player_id].get('gameUpdate') or self.events[player_id].get('gameStart')
        return state.get('yourWord', [])

    def get_actual_word(self, player_id):
        """Retorna la palabra real del estado final"""
        state = self.events[player_id].get('gameOver', {})
        return state.get('actualWord', '')

    def clear_event(self, player_id, event_name):
        """Limpia un evento específico para esperar el siguiente"""
        if event_name in self.events[player_id]:
            del self.events[player_id][event_name]

    def exhaust_attempts(self, player_id):
        """Envía letras hasta acumular 6 intentos fallidos"""
        alphabet = list('BCDFGHJKLMNPQRSTVWXYZ') + list('AEIOU')
        sent = 0
        for letter in alphabet:
            if sent >= 8:
                break
            state = (self.events[player_id].get('gameUpdate')
                     or self.events[player_id].get('gameStart'))
            if state:
                used = state.get('yourUsedLetters', [])
                if letter not in used:
                    self.send_letter(player_id, letter)
                    time.sleep(0.5)
                    sent += 1
            if 'gameOver' in self.events[player_id]:
                break