<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

// Nécessite la tâche cron du serveur : * * * * * php artisan schedule:run
Schedule::command('app:remind-pending-candidates')->hourly()->withoutOverlapping();
// Vitalité des candidats absents depuis plus de 14 jours (lot J3)
Schedule::command('app:vitalite')->dailyAt('02:00')->timezone('Africa/Porto-Novo')->withoutOverlapping();
Schedule::command('app:expire-proposals')->hourly()->withoutOverlapping();

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');
