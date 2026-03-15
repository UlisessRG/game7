*** Settings ***
Library           resources/socket_library.py
Suite Teardown    Disconnect All Players

*** Test Cases ***

Agotar intentos genera gameOver
    [Documentation]    Al usar 6 intentos fallidos debe llegar el evento gameOver
    Connect Player    jugador1
    Connect Player    jugador2
    Wait For Event    jugador1    gameStart
    Wait For Event    jugador2    gameStart
    Exhaust Attempts    jugador1
    Wait For Event    jugador1    gameOver    timeout=15
    Game Should Be Over    jugador1
    [Teardown]    Disconnect All Players

GameOver incluye la palabra real
    [Documentation]    El estado final debe incluir la palabra que había que adivinar
    Connect Player    jugador1
    Connect Player    jugador2
    Wait For Event    jugador1    gameStart
    Wait For Event    jugador2    gameStart
    Exhaust Attempts    jugador1
    Wait For Event    jugador1    gameOver    timeout=15
    Actual Word Should Be Present    jugador1
    [Teardown]    Disconnect All Players

Rival recibe gameOver cuando el otro jugador termina
    [Documentation]    El otro jugador también debe saber que la partida terminó
    Connect Player    jugador1
    Connect Player    jugador2
    Wait For Event    jugador1    gameStart
    Wait For Event    jugador2    gameStart
    Exhaust Attempts    jugador1
    Wait For Event    jugador1    gameOver    timeout=15
    Wait For Event    jugador2    gameOver    timeout=15
    Event Should Exist    jugador2    gameOver
    [Teardown]    Disconnect All Players