*** Settings ***
Library           resources/socket_library.py
Suite Teardown    Disconnect All Players

*** Test Cases ***

Un solo jugador no recibe gameStart
    [Documentation]    Con un solo jugador conectado no debe iniciar la partida
    Connect Player    jugador1
    Wait For Event    jugador1    waiting
    Event Should Not Exist    jugador1    gameStart
    [Teardown]    Disconnect All Players

El segundo jugador dispara el inicio de partida
    [Documentation]    Al conectar el segundo jugador ambos reciben gameStart
    Connect Player    jugador1
    Connect Player    jugador2
    Wait For Event    jugador1    gameStart    timeout=5
    Wait For Event    jugador2    gameStart    timeout=5
    Event Should Exist    jugador1    gameStart
    Event Should Exist    jugador2    gameStart
    [Teardown]    Disconnect All Players

GameStart contiene datos del juego
    [Documentation]    El evento gameStart debe incluir playerName y yourWord
    Connect Player    jugador1
    Connect Player    jugador2
    ${state}=    Wait For Event    jugador1    gameStart
    Should Not Be Empty    ${state}[playerName]
    Should Not Be Empty    ${state}[yourWord]
    [Teardown]    Disconnect All Players