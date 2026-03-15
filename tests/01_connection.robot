*** Settings ***
Library           resources/socket_library.py
Suite Teardown    Disconnect All Players

*** Test Cases ***

Jugador se conecta y recibe evento waiting
    [Documentation]    Al conectarse solo un jugador debe recibir 'waiting'
    Connect Player    jugador1
    Wait For Event    jugador1    waiting
    Event Should Exist    jugador1    waiting
    [Teardown]    Disconnect All Players

Dos jugadores se conectan y reciben gameStart
    [Documentation]    Al conectarse dos jugadores ambos deben recibir 'gameStart'
    Connect Player    jugador1
    Connect Player    jugador2
    Wait For Event    jugador1    gameStart
    Wait For Event    jugador2    gameStart
    Event Should Exist    jugador1    gameStart
    Event Should Exist    jugador2    gameStart
    [Teardown]    Disconnect All Players

Jugador desconectado notifica al rival
    [Documentation]    Si un jugador se va, el otro recibe 'opponentDisconnected'
    Connect Player    jugador1
    Connect Player    jugador2
    Wait For Event    jugador1    gameStart
    Disconnect Player    jugador1
    Wait For Event    jugador2    opponentDisconnected
    Event Should Exist    jugador2    opponentDisconnected
    [Teardown]    Disconnect All Players